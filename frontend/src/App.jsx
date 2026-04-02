import {BrowserRouter as Router, Route, Routes, useLocation} from 'react-router-dom';
import Header from "./components/Header.jsx";
import Home from "./components/Home.jsx";
import NotFound from "./components/NotFound.jsx";
import AuthModal from "./components/AuthModal.jsx";
import ActivateAccount from "./components/ActivateAccount.jsx"
import AfterRegistration from "./components/AfterRegistration.jsx"
import ResetPasswordConfirm from "./components/ResetPasswordConfirm.jsx"
import NewsList from "./components/NewsList.jsx";
import { ToastContainer, toast } from "react-toastify";
import FullNews from "./components/FullNews.jsx";
import UserProfile from "./components/UserProfile.jsx";
import Economy from "./components/Economy.jsx";
import AdditionalIndicator from "./components/AdditionalIndicator.jsx";
import CurrencyChart from "./components/CurrencyChart.jsx";
import Historical from "./components/HistoricalPair.jsx";


function App() {
  return (
      <Router>
          <Header />
          <Routes>
              <Route path="/" element={<Home />} />
              <Route path="*" element={<NotFound />} />
              <Route path="/activate/:uid/:token" element={<ActivateAccount />} />
              <Route path="/successful-registration" element={<AfterRegistration />} />
              <Route path="/password/reset/confirm/:uid/:token" element={<ResetPasswordConfirm />} />
              <Route path="/news/:param" element={<NewsList />} />
              <Route path="/news/article/:id" element={<FullNews />} />
              <Route path="/profile" element={<UserProfile />} />
              <Route path="/economy/:param/:indicator" element={<Economy />} />
              <Route path="/economy/additional/:country/:indicator" element={<AdditionalIndicator />} />
              <Route path="/currency/preview/:currency_pair" element={<CurrencyChart />} />
              <Route path="/currency/historical/:currency_pair" element={<Historical />} />
          </Routes>
          <AuthModal />
          <ToastContainer />
      </Router>
  )
}

export default App