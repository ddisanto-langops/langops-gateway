# LangOps Gateway
The LangOps Gateway exists to validate, process and forward incoming webhooks and decide which upstream services to invoke. It is meant to be an expandable platform for multiple webhook sources and upstream clients.

## Key Concepts
- **Routes**: An exposed endpoint (in this case, using Express.js) which receives webhooks and calls the appropriate  handler (see below). Multiple route files can exist and should all be mounted in server.ts. The route file itself mounts any custom middleware.  
- **Middleware**: Custom middleware using request/response, e.g. checking source IP or validating payloads. It should be mounted in the route file to keep the server file clean.
- **Handler**: Class whose methods are invoked when a webhook is received. It instantiates an instance of the client class (see below) and calls the client methods based on the logic defined in the handler.
- **Client**: Class that defines what methods can be invoked to call an upstream service, e.g. an API. Should be instantiated in the handler.

## Environment Variables
**The following variables must be set:**  
`PORT`: Port to expose  

*Trello*  
`TRELLO_BOARD_ID`: Defines the board to fetch data from  
`TRELLO_KEY`: Required for authentication  
`TRELLO_TOKEN`: Required for authentication  
`TRELLO_SECRET`: Required for authentication  
`TRELLO_CALLBACK_URL`: Required for webhook signature verification  

*LangOps API*  
`BASEPATH`: Where to find the API  
`CF_ACCESS_CLIENT_ID`: Required for API authentication  
`CF_ACCESS_CLIENT_SECRET`: Required for API authentication

## Example Workflow (Trello -> LangOps API)
1) A webook is received from Trello by the `/webhooks/trello` endpoint
2) Middleware runs to verify signature and source IP
3) If middleware validates the payload, it is passed to the handler  
4) The handler reads the webhook and decides which upstream (client) services to call, such as `api/v1/products/add`