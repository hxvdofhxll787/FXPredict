import React, { useState, useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { toast } from "react-toastify";
import { useSelector, useDispatch } from "react-redux";
import { resetPasswordConfirm } from "../features/auth/AuthSlice.jsx";
import "./ResetPasswordConfirm.css"

const ResetPasswordConfirm = () => {
    const { uid, token } = useParams()
    const [formData, setFormData] = useState({
        "new_password": "",
        "re_new_password": "",
    })

    const { new_password, re_new_password } = formData

    const navigate = useNavigate()
    const dispatch = useDispatch()

    const { isLoading, isError, isSuccess, message } = useSelector((state) => state.auth)

    const handleChange = (e) => {
        const name = e.target.name

        setFormData((prev) => ({
            ...prev,
            [e.target.name]: e.target.value
        })
        )

        document.getElementById(name).style.borderColor = ""
    }

    const validateResetPasswordConfirmForm = () => {
        if (!new_password) {
            toast.error("Введите пароль");
            document.getElementById('new_password').style.borderColor = "red"
            return false;
        }
        if (new_password.length < 8) {
            toast.error("Пароль должен содержать минимум 8 символов");
            document.getElementById('new_password').style.borderColor = "red"
            return false;
        }
        if (new_password !== re_new_password) {
            toast.error("Пароли не совпадают");
            document.getElementById('new_password').style.borderColor = "red"
            document.getElementById('re_new_password').style.borderColor = "red"
            return false;
        }
        return true;
    };

    const handleSubmit = (e) => {
        e.preventDefault()

        if (!validateResetPasswordConfirmForm()) return

        const userData = {
            uid,
            token,
            new_password,
            re_new_password
        }

        dispatch(resetPasswordConfirm(userData))
    }

    useEffect(() => {
        if (isError) {
            toast.error(message)
        }

        if (isSuccess) {
            navigate("/")

            toast.success("Пароль успешно восстановлен!")
        }
    }, [isError, isSuccess, message, navigate, dispatch])

    return (
        <div className="content">
            <div className="reset_password_confirm">
                <h2>
                    Введите новый пароль
                </h2>
                <form>
                    <div className="form_component">
                        <label htmlFor="password">
                            Новый пароль
                        </label>
                        <input
                            type="password"
                            name="new_password"
                            id="new_password"
                            className="input_text"
                            onChange={handleChange}
                            value={new_password}
                            required
                        />
                    </div>
                    <div className="form_component">
                        <label htmlFor="password">
                            Повторите пароль
                        </label>
                        <input
                            type="password"
                            name="re_new_password"
                            id="re_new_password"
                            className="input_text"
                            onChange={handleChange}
                            value={re_new_password}
                            required
                        />
                    </div>
                    <div className="form_component">
                        <button
                            type="submit"
                            onClick={handleSubmit}
                        >
                            Восстановить пароль
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}

export default ResetPasswordConfirm;