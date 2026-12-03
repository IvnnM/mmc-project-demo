import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './app/App'
import { repairUnpostedConfirmedDeliveries } from './data/queries/deliveries'
import { ensureInitialData } from './data/seed'
import 'bootstrap/dist/css/bootstrap.min.css'
import 'bootstrap-icons/font/bootstrap-icons.css'
import './index.css'

ensureInitialData()
repairUnpostedConfirmedDeliveries()

ReactDOM.createRoot(document.getElementById('root') as HTMLElement).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
)
