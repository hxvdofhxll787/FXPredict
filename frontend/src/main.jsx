import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import { AuthModalProvider } from "./components/AuthModalContext.jsx";
import { Provider } from "react-redux";
import { store } from './app/store'

createRoot(document.getElementById('root')).render(
    <StrictMode>
        <Provider store={store}>
            <AuthModalProvider>
                <App />
            </AuthModalProvider>
        </Provider>
    </StrictMode>,
)
