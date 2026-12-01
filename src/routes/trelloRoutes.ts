import { Router } from 'express'
import { TrelloHandler } from '../handlers/trelloHandler.js'
import { TrelloWebhook } from '../../types/trello.js'
import { checkIpAddress, verifySignature } from '../middleware/trelloMiddleware.js'

const trelloRouter = Router()

trelloRouter.use(checkIpAddress)
trelloRouter.use(verifySignature)

const handler = new TrelloHandler()

trelloRouter.head("/webhooks/trello", (req, res) => {
    return res.sendStatus(200)
})

trelloRouter.post("/webhooks/trello", async (req, res) => {
   
    const rawWebHook = req.body as TrelloWebhook

    try {
        await handler.processWebhook(rawWebHook)
        res.sendStatus(200)

    } catch (error) {
        error instanceof Error ?
        console.log('\nFailed to parse webhook JSON after validation:', error) :
        console.log("\nUnknown error attempting to parse webhook")
        res.sendStatus(500)
    }
})

export default trelloRouter