export interface TrelloWebhook {
  action: {
    data: {
        card: {
            name: string
            id: string
        }
    }
    type: string
    date: string
    memberCreator: {
      fullName: string
    }
  }
}

export interface RawTrelloCard {
  id: string
  name: string
  labels?: [
    {
        id: string
        name: string
    }
  ]
  due?: string | null
  dateLastActivity: string
  url: string
  isTemplate: boolean
  dateClosed?: string
  actions: [
    {
        data: {
            checkItem?: {
                id: string
                name: string
                state: string
            }
        }
        type: string
        date: string
    }
  ]
  attachments?: [
    {
        name: string
        url: string
    }
  ]
  customFieldItems?: [
    {
        idCustomField: string
        value: {
            checked?: string
            text?: string
        }
    }
  ]
  idLabels: string[]
}

export interface TrelloIPAddresses {
  creationDate: string
  syncToken: number
  items: [
    {
      network: string
      mask_len: number
      cidr: string
      mask: string
      "region": [
        string
      ],
      "product": [
        string
      ],
      "direction": [
        string
      ],
      "perimeter": string
    }
  ]
}