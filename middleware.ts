import { TrelloIPAddresses } from './types/trello.js'
import { Request, Response, NextFunction } from 'express'

function getTimeStamp() {
    const dateFormat = new Intl.DateTimeFormat("sv-SE", {
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
        hour12: false
    })
    return dateFormat.format(new Date())
}

function log(req: Request, customMessage: string) {
    const ip = req.ip?.replace(/^::ffff:/, '') ?? 'NULL'
    const base = `\nReceived ${req.method} request at ${getTimeStamp()} from ${ip}`
    console.log(`${base} | Message: ${customMessage}`)
}

export async function checkIpAddress(req: Request, res: Response, next: NextFunction) {
        /**
         * Trello publishes IP addresses to trust on its website.
         * Any IP that has 'trello' listed in the 'products' field can be trusted.
         * 
        */
        const trelloIps = await fetch('https://ip-ranges.atlassian.com/')
        const trelloIpsJson = await trelloIps.json() as TrelloIPAddresses
        const getTrustedIps = (trelloIpsJson: TrelloIPAddresses) => {
            const ips = []
            for (const item of trelloIpsJson.items) {
                if (item.product.includes("trello")) {
                    ips.push(item.network)
                }
            }
            return ips            
        }
        const trustedIps = getTrustedIps(trelloIpsJson)
        const reqIp = req.ip?.replace(/^::ffff:/, '')
        
        if (!reqIp) {
            log(req, "Could not get IP, responding with 401.")
            return res.status(401).send('Unauthorized')
        }

        if (!trustedIps.includes(reqIp)) {
            log(req, "IP is not trusted, responding with 403. See Trello source IPs for more info.")
            return res.status(403).send('Forbidden')
        }

        log(req, "Trusted IP from Trello")

        next()
    }