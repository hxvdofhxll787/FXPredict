import { useAuthModal } from "./AuthModalContext";
import "./AuthModal.css"
import LogoImg from "../assets/logo.png"
import React from "react";
import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import {login, register, reset, resetPassword, getUserInfo } from "../features/auth/AuthSlice";
import { useNavigate, useLocation } from "react-router-dom";
import {toast} from "react-toastify";

function LoginForm({ modalType, openModal, closeModal }) {
    const initialFormData = {
        email: "",
        password: "",
    };

    const [formData, setFormData] = useState(initialFormData);

    useEffect(() => {
        setFormData(initialFormData);
    }, [modalType]);

    const { email, password } = formData

    const dispatch = useDispatch();
    const navigate = useNavigate()

    const { user, isLoading, isError, isSuccess, message } = useSelector( (state) => state.auth )

    const handleChange = (e) => {
        const name = e.target.name;

        setFormData( (prev) => ({
            ...prev,
            [e.target.name]: e.target.value
        })
        )

        document.getElementById(name).style.borderColor = ''
    }

    const validateLoginForm = () => {
        if (!email) {
            toast.error("Введите ваш email");
            document.getElementById('email').style.borderColor = "red"
            return false;
        }
        if (!password) {
            toast.error("Введите пароль");
            document.getElementById('password').style.borderColor = "red"
            return false;
        }
        if (!/\S+@\S+\.\S+/.test(email)) {
            toast.error("Введите корректный email");
            document.getElementById('email').style.borderColor = "red"
            return false;
        }
        return true;
    };

    const handleSubmit = (e) => {
        e.preventDefault()

        if (!validateLoginForm()) return

        const userData = {
            email: email.toLowerCase(),
            password,
        }

        dispatch(login(userData))
    }

    const path = useLocation().pathname

    useEffect( () => {
        if (isError) {
            toast.error("Неправильный адрес электронной почты или пароль!")
            document.getElementById('email').style.borderColor = "red"
            document.getElementById('password').style.borderColor = "red"
        }

        if (isSuccess || user) {
            navigate(path)

            closeModal()
        }

        dispatch(reset())
        dispatch(getUserInfo())

    }, [isError, isSuccess, user, navigate, closeModal, dispatch])

    return (
        <>
            <button
                type="button"
                onClick={closeModal}
                className="close"
            >
            </button>
            <img src={LogoImg} className="logo_img" alt="FXPredict"/>
            <h2 className="heading">Войти</h2>
            <form>
                <div className="form_component">
                    <label htmlFor="email">
                        Email
                    </label>
                    <input
                        type="email"
                        name="email"
                        id="email"
                        className="input_text email"
                        onChange={handleChange}
                        required
                    />
                </div>
                <div className="form_component">
                    <label htmlFor="password">
                        Пароль
                    </label>
                    <input
                        type="password"
                        name="password"
                        id="password"
                        className="input_text"
                        onChange={handleChange}
                        required
                    />
                </div>
                <div className="form_component_re">
                    <span>
                        <span>Нет учётной записи? </span>
                        <button
                            type="button"
                            onClick={() => openModal("register")}
                            className="link"
                        >
                            Зарегистрироваться
                        </button>
                    </span>
                    <button
                        type="button"
                        onClick={() => openModal("recover")}
                        className="link"
                    >
                        Забыли пароль?
                    </button>
                </div>
                <div className="form_component">
                    <button
                        type="submit"
                        className="submit"
                        onClick={handleSubmit}
                    >
                        Войти
                    </button>
                </div>
            </form>
        </>
    )
}

function RegisterForm ({ modalType, openModal, closeModal }) {
    const initialFormData = {
        first_name: "",
        last_name: "",
        email: "",
        password: "",
        re_password: "",
    };

    const [formData, setFormData] = useState(initialFormData);

    useEffect(() => {
        setFormData(initialFormData);
    }, [modalType]);

    const { first_name, last_name, email, password, re_password } = formData

    const dispatch = useDispatch();
    const navigate = useNavigate()

    const { user, isLoading, isError, isSuccess, message } = useSelector( (state) => state.auth )

    const handleChange = (e) => {
        const name = e.target.name

        setFormData( (prev) => ({
            ...prev,
            [e.target.name]: e.target.value
        })
        )

        document.getElementById(name).style.borderColor = ""
    }

    const validateRegisterForm = () => {
        if (!first_name) {
            toast.error("Введите ваше имя");
            document.getElementById('first_name').style.borderColor = "red"
            return false;
        }
        if (!last_name) {
            toast.error("Введите вашу фамилию");
            document.getElementById('last_name').style.borderColor = "red"
            return false;
        }
        if (!email) {
            toast.error("Введите ваш email");
            document.getElementById('email').style.borderColor = "red"
            return false;
        }
        if (!/\S+@\S+\.\S+/.test(email)) {
            toast.error("Введите корректный email");
            document.getElementById('email').style.borderColor = "red"
            return false;
        }
        if (!password) {
            toast.error("Введите пароль");
            document.getElementById('password').style.borderColor = "red"
            return false;
        }
        if (password.length < 8) {
            toast.error("Пароль должен содержать минимум 8 символов");
            document.getElementById('password').style.borderColor = "red"
            return false;
        }
        if (password !== re_password) {
            toast.error("Пароли не совпадают");
            document.getElementById('password').style.borderColor = "red"
            document.getElementById('re_password').style.borderColor = "red"
            return false;
        }
        return true;
    };

    const handleSubmit = (e) => {
        e.preventDefault()

        if (!validateRegisterForm()) return

        const userData = {
            first_name: first_name.charAt(0).toUpperCase() + first_name.slice(1).toLowerCase(),
            last_name: last_name.charAt(0).toUpperCase() + last_name.slice(1).toLowerCase(),
            email: email.toLowerCase(),
            password,
            re_password
        }

        dispatch(register(userData))
    }

    useEffect( () => {
        if (isError) {
            toast.error("На эту электронную почту уже зарегистрирован аккаунт")
            document.getElementById('email').style.borderColor = "red"
        }

        if (isSuccess || user) {
            navigate("/successful-registration")

            closeModal()
        }

        dispatch(reset())

    }, [isError, isSuccess, user, navigate, closeModal, dispatch])

    return (
        <>
            <button
                type="button"
                onClick={closeModal}
                className="close"
            >
            </button>
            <img src={LogoImg} className="logo_img" alt="FXPredict"/>
            <h2 className="heading">Регистрация</h2>
            <form>
                <div className="form_component">
                    <label htmlFor="email">
                        Имя
                    </label>
                    <input
                        type="text"
                        name="first_name"
                        id="first_name"
                        className="input_text"
                        onChange={handleChange}
                        value={first_name}
                        required
                    />
                </div>
                <div className="form_component">
                    <label htmlFor="email">
                        Фамилия
                    </label>
                    <input
                        type="text"
                        name="last_name"
                        id="last_name"
                        className="input_text"
                        onChange={handleChange}
                        value={last_name}
                        required
                    />
                </div>
                <div className="form_component">
                    <label htmlFor="email">
                        Email
                    </label>
                    <input
                        type="email"
                        name="email"
                        id="email"
                        className="input_text"
                        onChange={handleChange}
                        value={email}
                        required
                    />
                </div>
                <div className="form_component">
                    <label htmlFor="password">
                        Пароль
                    </label>
                    <input
                        type="password"
                        name="password"
                        id="password"
                        className="input_text"
                        onChange={handleChange}
                        value={password}
                        required
                    />
                </div>
                <div className="form_component">
                    <label htmlFor="password2">
                        Повторите пароль
                    </label>
                    <input
                        type="password"
                        name="re_password"
                        id="re_password"
                        className="input_text"
                        onChange={handleChange}
                        value={re_password}
                        required
                    />
                </div>
                <div className="form_component_re">
                    <span>
                        <span>Есть учётная запись? </span>
                        <button
                            type="button"
                            onClick={() => openModal("login")}
                            className="link"
                        >
                            Войти
                        </button>
                    </span>
                </div>
                <div className="form_component">
                    <button
                        type="submit"
                        onClick={handleSubmit}
                    >
                        Зарегистрироваться
                    </button>
                </div>
            </form>
        </>
    )
}

function  ResetPasswordForm ({ modalType, openModal, closeModal }) {
    const initialFormData = {
        email: "",
    };

    const [formData, setFormData] = useState(initialFormData);

    useEffect(() => {
        setFormData(initialFormData);
    }, [modalType]);

    const { email} = formData

    const dispatch = useDispatch();
    const navigate = useNavigate()

    const { isLoading, isError, isSuccess, message } = useSelector( (state) => state.auth )

    const handleChange = (e) => {
        const name = e.target.name

        setFormData( (prev) => ({
            ...prev,
            [e.target.name]: e.target.value
        })
        )

        document.getElementById(name).style.borderColor = ""
    }

    const validateResetForm = () => {
        if (!email) {
            toast.error("Пожалуйста, введите email");
            document.getElementById('email').style.borderColor = "red"
            return false;
        }
        if (!/\S+@\S+\.\S+/.test(email)) {
            toast.error("Пожалуйста, введите корректный email");
            document.getElementById('email').style.borderColor = "red"
            return false;
        }
        return true;
    };

    const handleSubmit = (e) => {
        e.preventDefault()

        if(!validateResetForm()) return

        const userData = {
            email
        }

        dispatch(resetPassword(userData))
    }

    const path = useLocation().pathname

    useEffect( () => {
        if (isError) {
            toast.error("Такой адрес электронной почты не найден")
            document.getElementById('email').style.borderColor = "red"
        }

        if (isSuccess) {
            navigate(path)

            toast.success("Письмо для восстановления пароля отправлено на вашу электронную почту.")

            closeModal()
        }

    }, [isError, isSuccess, navigate, closeModal, dispatch])

    return (
        <>
            <button
                type="button"
                onClick={closeModal}
                className="close"
            >
            </button>
            <img src={LogoImg} className="logo_img" alt="FXPredict"/>
            <h2 className="heading recover_heading">Введите свой адрес электронной почты, и мы вышлем вам ссылку для восстановления пароля</h2>
            <form>
                <div className="form_component">
                    <label htmlFor="email">
                        Email
                    </label>
                    <input
                        type="email"
                        name="email"
                        id="email"
                        className="input_text"
                        onChange={handleChange}
                        value={email}
                        required
                    />
                </div>
                <div className="form_component">
                    <button
                        type="submit"
                        onClick={handleSubmit}
                    >
                        Отправить
                    </button>
                </div>
            </form>
        </>
    )
}

function AuthModal() {
    const { isModalOpen, modalType, openModal, closeModal } = useAuthModal();

    if (!isModalOpen) return null;

    return (
        <div className="back" onClick={closeModal}>
            <div className="div_form" onClick={(e) => e.stopPropagation()}>
                {modalType === "login" && (
                    <LoginForm
                        openModal={openModal}
                        modalType={modalType}
                        closeModal={closeModal}
                    />
                )}

                {modalType === "register" && (
                    <RegisterForm
                        openModal={openModal}
                        modalType={modalType}
                        closeModal={closeModal}
                    />
                )}
                {modalType === "recover" && (
                    <ResetPasswordForm
                        openModal={openModal}
                        modalType={modalType}
                        closeModal={closeModal}
                    />
                )}
            </div>
        </div>
    );
}

export default AuthModal;