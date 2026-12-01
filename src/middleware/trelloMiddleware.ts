import { TrelloIPAddresses, TrelloWebhook } from '../../types/trello.js'
import { Request, Response, NextFunction } from 'express'
import ipaddr from 'ipaddr.js'
import crypto from "crypto"

let cachedCidrs: [ipaddr.IPv4 | ipaddr.IPv6, number][] = []
let lastFetchTime = 0
const CACHE_TTL_MS = 6 * 60 * 60 * 1000 // 6 hours

async function getTrustedCidrs(): Promise<[ipaddr.IPv4 | ipaddr.IPv6, number][]> {
    const now = Date.now()
    if (cachedCidrs.length > 0 && now - lastFetchTime < CACHE_TTL_MS) {
        return cachedCidrs
    }

    const response = await fetch('https://ip-ranges.atlassian.com/')
    const data = (await response.json()) as TrelloIPAddresses

    const parsedCidrs: [ipaddr.IPv4 | ipaddr.IPv6, number][] = []

    for (const item of data.items) {
        // Check for both "trello" product AND "egress" direction
        if (item.product.includes('trello') && item.direction.includes('egress')) {
            try {
                parsedCidrs.push(ipaddr.parseCIDR(item.cidr))
            } catch (err) {
                console.error(`Failed to parse CIDR ${item.cidr}:`, err)
            }
        }
    }

    cachedCidrs = parsedCidrs
    lastFetchTime = now
    return cachedCidrs
}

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
    const rawIp = req.ip

    if (!rawIp || !ipaddr.isValid(rawIp)) {
        log(req, "Could not get valid IP, responding with 401.")
        return res.status(401).send('Unauthorized')
    }

    // ipaddr.process() automatically converts IPv4-mapped IPv6 addresses (like ::ffff:104.192.142.245) into clean IPv4 objects
    const parsedReqIp = ipaddr.process(rawIp)

    try {
        const trustedCidrs = await getTrustedCidrs()

        // Match the incoming IP against each CIDR block (ensuring IPv4 matches IPv4, IPv6 matches IPv6)
        const isTrusted = trustedCidrs.some(([rangeIp, prefixLength]) => {
            return parsedReqIp.kind() === rangeIp.kind() && parsedReqIp.match([rangeIp, prefixLength])
        })

        if (!isTrusted) {
            log(req, "IP is not trusted, responding with 403. See Trello source IPs for more info.")
            return res.status(403).send('Forbidden')
        }

        log(req, "Trusted IP from Trello")
        
        next()

    } catch (error) {
        console.error("Error verifying Trello IP:", error)
        return res.status(500).send('Internal Server Error')
    }
}

export function verifySignature(req: Request, res: Response, next: NextFunction) {
    const callbackUrl = process.env.TRELLO_CALLBACK_URL ?? ""
    const trelloSecret = process.env.TRELLO_SECRET ?? ""
    
    const signature = req.headers['x-trello-webhook'] as string
    if (!signature) {
        return res.status(401).send('Unauthorized: missing X-Trello-Webhook header')
    }

    if (!trelloSecret || !callbackUrl) {
        return res.status(500).send("Internal server error: Trello secret or callback URL not configured.")
    }

    const rawBody = (req as any).rawBody
    if (!rawBody) {
        return res.status(400).send('Bad Request: missing raw body')
    }   
    
    const content = rawBody + callbackUrl;
   
    const computedSignature = crypto
    .createHmac('sha1', trelloSecret)
    .update(content)
    .digest('base64')

    const sigBuf = Buffer.from(signature);
    const computedBuf = Buffer.from(computedSignature);

    if (sigBuf.length !== computedBuf.length) return false;

    const isValid = crypto.timingSafeEqual(sigBuf, computedBuf);

    if (!isValid) {
        log(req, `\nUnauthorized signature sent from IP: ${req.ip}`)
        return res.status(403).send('Forbidden: invalid signature')
    }
    
    next()

}