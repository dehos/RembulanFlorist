import React from "react"
import ReactDOM from "react-dom/client"
import App from "./App"
import { bacaTema, terapkanTema } from "./lib/tema"
import "./index.css"

terapkanTema(bacaTema())

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
)
