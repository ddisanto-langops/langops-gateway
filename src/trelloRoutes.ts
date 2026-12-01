import { Router } from 'express'
import { TrelloAdapter } from './adapters/trelloAdapter.js'
import { TrelloWebhook } from '../types/trello.js'
import { checkIpAddress } from '../middleware.js'



const trelloRouter = Router()
//trelloRouter.use(checkIpAddress)

const adapter = new TrelloAdapter()

trelloRouter.head("/webhooks/trello", (req, res) => {
    return res.sendStatus(200)
})

trelloRouter.post("/webhooks/trello", async (req, res) => {
    
    
    const signature = req.headers['x-trello-webhook'] as string
    const rawWebHook = req.body as TrelloWebhook
    
    if (!signature) {
        return res.status(400).send('Missing X-Trello-Webhook header')
    }

    const isValid = adapter.verifySignature(JSON.stringify(rawWebHook), signature)

    if (!isValid) {
        console.warn(`\nUnauthorized signature sent from IP: ${req.ip}`)
        return res.status(401).send('Unauthorized: invalid signature')
    }
    
    
    try {
        await adapter.processWebhook(rawWebHook)

    } catch (parseError) {
        console.log('\nFailed to parse webhook JSON after validation:', parseError);
    }
    res.sendStatus(200)
})


export default trelloRouter