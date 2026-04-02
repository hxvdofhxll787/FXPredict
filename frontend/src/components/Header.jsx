import React, { useState, useRef, useEffect } from "react";
import {NavLink, Link, useLocation, useNavigate} from "react-router-dom";
import LogoImg from "../assets/logo.png";
import { useAuthModal } from "./AuthModalContext";
import Subscriptions from "./Subscriptions.jsx";
import "./Header.css"
import { RiLogoutBoxLine, RiLoginBoxLine } from "react-icons/ri";
import { BiSolidUserAccount } from "react-icons/bi";
import { useDispatch, useSelector } from "react-redux";
import { logout, reset } from "../features/auth/AuthSlice.jsx"
import { PiStarBold } from "react-icons/pi";
import { RiAdminLine } from "react-icons/ri";
import axios from "axios";

function Logo() {
    return (
        <div className="logo">
            <NavLink to="/"><img src={LogoImg} className="logo_img" alt="FXPredict"/></NavLink>
        </div>
    )
}

function MainMenu() {
    const [activeMenu, setActiveMenu] = useState(null);

    const menuItems = [
        {
            title: "Новости",
            to: "news/all",
            class: `${useLocation().pathname.slice(0,5) === '/news' ? 'news-header' : ''}`,
            submenu_title: "ИСТОЧНИКИ",
            submenu: [
                { title: "РБК Инвестиции", to: "/news/rbc-investments" },
                { title: "РБК Крипто", to: "/news/rbc-crypto" },
                { title: "ТАСС", to: "/news/tass" },
                { title: "Lenta", to: "/news/lenta" }
            ]
        },
        {
            title: "Валютные пары",
            class: `${useLocation().pathname.slice(0,5) === '/curr' ? 'currency-header' : ''}`,
            submenu: [
                { title: "USD/RUB", to: "/currency/preview/USDRUB" },
                { title: "EUR/RUB", to: "/currency/preview/EURRUB" },
                { title: "EUR/USD", to: "/currency/preview/EURUSD" }
            ]
        },
        {
            title: "Экономика",
            to: "/economy/russian-federation/RUINTR",
            class: `${useLocation().pathname.slice(0,5) === '/econ' ? 'economy-header' : ''}`,
            submenu_title: "СТРАНЫ",
            submenu: [
                { title: "Россия", to: "/economy/russian-federation/RUINTR" },
                { title: "США", to: "/economy/united-states/USINTR" },
                { title: "Европейский союз", to: "/economy/european-union/EUINTR" }
            ]
        },
    ];

    return (
        <nav className="main_menu">
            <ul className="menu">
                {menuItems.map((item, index) => (
                    <li
                        key={index}
                        className="menu-item"
                        onMouseEnter={() => setActiveMenu(index)}
                        onMouseLeave={() => setActiveMenu(null)}
                        aria-haspopup={!!item.submenu}
                        aria-expanded={activeMenu === index}
                    >
                        <Link to={item.to} className={`menu_link ${activeMenu === index ? ' hovered' : ''} ${item.class}`} onClick={() => setActiveMenu(null)}>{item.title}</Link>
                        {activeMenu === index && item.submenu && (
                            <div className="div_submenu">
                                <ul className="submenu">
                                    <li className={item.submenu_title ? 'submenu-title' : 'submenu-title-hidden'}>{item.submenu_title}</li>
                                    {item.submenu.map((subItem, subIndex) => (
                                        <Link to={subItem.to} className="submenu_link" onClick={() => setActiveMenu(null)}>
                                            <li className="submenu-source" key={subIndex}>{subItem.title}</li>
                                        </Link>
                                    ))}
                                </ul>
                            </div>
                        )}
                    </li>
                ))}
            </ul>
        </nav>
    );
}

function Login() {
    // Авторизация модалка
    const [isOpen, setIsOpen] = useState(false);
    const dropdownRef = useRef(null);
    const { openModal } = useAuthModal();

    //Подписки модалка
    const [isModalOpen, setIsModalOpen] = useState(false)

    const openSubModal = () => setIsModalOpen(true)
    const closeSubModal = () => setIsModalOpen(false)

    const getUserInfo = () => {
        const userInfo = localStorage.getItem("userInfo")

        if (userInfo) {
            return JSON.parse(userInfo)
        }

        return null
    }

    const getUserSubscription = () => {
        const userSubscription = localStorage.getItem("userSub")

        if (userSubscription) return JSON.parse(userSubscription)

        return null
    }

    const userSubscription = getUserSubscription()

    const userInfo = getUserInfo()

    const navigate = useNavigate()
    const dispatch = useDispatch()

    const { user } = useSelector((state) => state.auth)

    const handleClick = () => {
        setIsOpen(!isOpen);
    }

    const handleLogout = () => {
        dispatch(logout())
        dispatch(reset())
        localStorage.removeItem("userInfo")
        localStorage.removeItem("userSub")
    }

    const handleCancelSubscription = () => {

    }

    useEffect(() => {
        const handleClickOutside = (event) => {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
                setIsOpen(false);
            }
        };

        document.addEventListener('mousedown', handleClickOutside);
        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
        };

    }, []);

    return (
        <>
            <div className="login" ref={dropdownRef}>
                {user ? (
                    userSubscription?.count !== 0 && userSubscription?.results[0]?.status !== 'active' ? (
                        <button onClick={openSubModal}>Оформить подписку</button>
                    ) : !userSubscription || userSubscription?.count === 0 ? (
                        <button onClick={openSubModal}>Оформить подписку</button>
                    ) : null
                ) : (
                    <button onClick={openModal.bind(null, "login")}>Оформить подписку</button>
                )}
                {user ?
                    <>
                        <div className={`user ${isOpen ? "active" : ""}`} onClick={handleClick}>{ userInfo?.first_name?.[0]?.toUpperCase() || "" }</div>
                    </>
                    :
                    <>
                        <svg version="1.1" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 129 129"
                             xmlns:xlink="http://www.w3.org/1999/xlink" enable-background="new 0 0 129 129"
                             className={`login_img ${isOpen ? "active" : ""}`} onClick={handleClick}>
                            <g>
                                <g>
                                    <path
                                        d="m64.3,71.6c18,0 32.6-14.6 32.6-32.6s-14.6-32.5-32.6-32.5-32.6,14.6-32.6,32.5 14.6,32.6 32.6,32.6zm0-56.6c13.2,0 24,10.8 24,24s-10.8,24-24,24-24-10.8-24-24 10.8-24 24-24z"/>
                                    <path
                                        d="m7.9,122.5h113.2c2.4,0 4.3-1.9 4.3-4.3 0-22.5-18.3-40.9-40.9-40.9h-40c-22.5,0-40.9,18.3-40.9,40.9-1.33227e-15,2.4 1.9,4.3 4.3,4.3zm36.6-36.6h40c16.4,0 29.9,12.2 32,28h-104c2.1-15.7 15.6-28 32-28z"/>
                                </g>
                            </g>
                        </svg>
                    </>
                }
                {isOpen && (
                    <nav>
                        <ul>
                            {user ?
                                <>
                                    <NavLink to="/profile" onClick={handleClick} className="loginLink">
                                        <li><BiSolidUserAccount size="21px" /> Профиль</li>
                                    </NavLink>
                                    {userSubscription && userSubscription.count !== 0 ?
                                        <>
                                            {userSubscription.results[0].status === 'active' ? null :
                                                <NavLink to="#" onClick={ () => { handleClick();openSubModal(); } } className="loginLink">
                                                    <li><PiStarBold size="21px" />FXPredict Premium</li>
                                                </NavLink>
                                            }
                                        </>
                                    :
                                        <NavLink to="#" onClick={ () => { handleClick();openSubModal(); } } className="loginLink">
                                            <li><PiStarBold size="21px" />FXPredict Premium</li>
                                        </NavLink>
                                    }
                                    {userInfo.is_staff && (
                                        <NavLink to="http://127.0.0.1:8000/admin/" className="loginLink">
                                            <li><RiAdminLine size="21px" />Админ панель</li>
                                        </NavLink>
                                    )}
                                    <NavLink to={useLocation().pathname === "/profile" ? "/" : useLocation().pathname} onClick={ () => { handleClick(); handleLogout();} } className="loginLink">
                                        <li><RiLogoutBoxLine size="21px" /> Выйти</li>
                                    </NavLink>
                                </>
                            :
                                <>
                                    <NavLink className="loginLink" onClick={() => openModal("login")}>
                                        <li onClick={handleClick}><RiLoginBoxLine size="21px" /> Войти</li>
                                    </NavLink>
                                </>
                            }
                        </ul>
                    </nav>
                )}
            </div>
            <Subscriptions isOpen={isModalOpen} onClose={closeSubModal} />
        </>
    )
}

function Header() {
    return (
        <header>
            <Logo />
            <MainMenu />
            <Login />
        </header>
    )
}

export default Header