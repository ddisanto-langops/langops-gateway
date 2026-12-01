import express, { type ErrorRequestHandler } from 'express';
import trelloRouter from './src/routes/trelloRoutes.js'
import helmet from 'helmet'
import cors from 'cors'

const app = express()
const PORT = Number(process.env.PORT) || 3200

app.set('trust proxy', 1)

app.use(helmet())

app.use(cors({
  origin: "localhost"
}))

app.use(express.json({
  verify: (req: any, _res, buf) => {
    req.rawBody = buf.toString('utf8')
  }
}))

// see trelloRoutes.ts for middleware specific to Trello
app.use(trelloRouter)

const errorHandler: ErrorRequestHandler = (err, req, res, next) => {
  const message = err instanceof Error ? err.message : 'Internal server error'
  res.status(500).json({ message });
};

app.use(errorHandler)

app.listen(PORT, () => console.log(`server running on port ${PORT}`))
