import React, {useEffect} from "react";
import "./ActivateAccount.css"
import { useDispatch, useSelector } from "react-redux";
import { activate, reset } from "../features/auth/AuthSlice.jsx"
import { useNavigate, useParams } from "react-router-dom";
import { toast } from "react-toastify";

const ActivateAccount = () => {

    const { uid, token } = useParams()
    const dispatch = useDispatch()
    const navigate = useNavigate()

    const { isLoading, isError, isSuccess, message } = useSelector( (state) => state.auth )

    const handleSubmit = (e) => {
        e.preventDefault()

        const userData = {
            uid,
            token
        }

        dispatch(activate(userData))
    }

    useEffect(() => {
        console.log('Effect triggered2', {isError, isSuccess, message});
        if (isError) {
            toast.error(message)

            navigate("/")
        }

        if (isSuccess) {
            toast.success("Аккаунт успешно активирован!")

            navigate("/")
        }

        dispatch(reset())

    }, [isError, isSuccess, navigate, dispatch])

    return (
        <div className="content">
            <div className="activate_account">
                <h2>
                    Нажмите на кнопку, чтобы активировать аккаунт!
                </h2>
                <button
                    type="submit"
                    onClick={handleSubmit}
                >
                    Активировать аккаунт
                </button>
            </div>
        </div>
    );
}

export default ActivateAccount;