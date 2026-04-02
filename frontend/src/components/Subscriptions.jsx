import React, {useEffect, useState} from "react";
import {Link} from "react-router-dom";
import "./Subscriptions.css"
import axios from "axios";
import {toast} from "react-toastify";
import {useNavigate} from "react-router-dom";
import {useSelector} from "react-redux";

function Subscriptions({ isOpen, onClose }) {
    const [subscriptions, setSubscriptions] = useState([]);
    const [selectedPlan, setSelectedPlan] = useState(null)

    const navigate = useNavigate()

    useEffect(() => {
        const fetchSubscriptions = async () => {
            try {
                const response = await axios.get('http://localhost:8000/api/subscription/')
                setSubscriptions(response.data.results);
                setSelectedPlan(response.data.results[0].id)
            } catch (error) {
                console.error('Ошибка загрузки подписок:', error);
            }
        };

        if (isOpen) fetchSubscriptions();
    }, [isOpen]);

    const handlePlanChange = (id) => {
        setSelectedPlan(id)
    }

    const { user } = useSelector((state) => state.auth)

    const getUserInfo = () => {
        const userInfo = localStorage.getItem("userInfo")

        if (userInfo) {
            return JSON.parse(userInfo)
        }

        return null
    }

    const userInfo = getUserInfo()

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!selectedPlan) return;

        try {
            const response = await axios.post('http://localhost:8000/api/user-subscriptions/', {
                id_subscription: selectedPlan
            }, {
                headers: {
                    'Authorization': `Bearer ${user.access}`
                }
            });

            const responseSub = await axios.get(`http://localhost:8000/api/subscriptionsuser/?id_user=${userInfo.id}&status=active`)
            localStorage.setItem("userSub", JSON.stringify(responseSub.data))

            onClose();

            navigate('/profile')

            toast.success('Подписка успешно оформлена!', {className: 'toast-success'});
        } catch (error) {
            console.error('Ошибка оформления подписки:', error);
            toast.error('Произошла ошибка при оформлении подписки', {className: 'toast-error'});
        }
    };

    if(!isOpen) return null

    if (subscriptions.length) {
        return (
            <div className="back" onClick={onClose}>
                <div className="subscriptions" onClick={(e) => e.stopPropagation()}>
                    <button
                        type="button"
                        className="close"
                        onClick={onClose}
                    >
                    </button>
                    <form onSubmit={handleSubmit}>
                        <h1>FXPredict Premium</h1>
                        <span className="subscriptions-span">Получайте прогнозы на основе нейронной сети, подписавшись на FXPredict Premium.</span>

                        <label htmlFor="year">
                            <input
                                type="radio"
                                id="year"
                                name="radio"
                                checked={selectedPlan === subscriptions[1]?.id}
                                onChange={() => handlePlanChange(subscriptions[1]?.id)}
                            />
                            <span className="subscriptions-plan">Ежегодная<span>400.00 &#x20bd; / месяц</span></span>
                            <span className="subscriptions-price">{subscriptions[1]?.price} &#x20bd;</span>
                        </label>

                        <label htmlFor="month">
                            <input
                                type="radio"
                                id="month"
                                name="radio"
                                checked={selectedPlan === subscriptions[0]?.id}
                                onChange={() => handlePlanChange(subscriptions[0]?.id)}
                            />
                            <span className="subscriptions-plan">Ежемесячная</span>
                            <span className="subscriptions-price">{subscriptions[0]?.price} &#x20bd;</span>
                        </label>

                        <div className="subscriptions-plus">
                            <span className="subscriptions-title">
                                Прогнозы
                            </span>
                            <span className="subscriptions-description">
                                Прогнозируемые изменения курсов валют, которые основаны на анализе нейронной сети.
                            </span>
                        </div>

                        <div className="subscriptions-plus">
                            <span className="subscriptions-title">
                                Уведомления
                            </span>
                            <span className="subscriptions-description">
                                Получайте уведомления в Telegram об изменениях на рынке Forex.
                            </span>
                        </div>

                        <button
                            type="submit"
                            className="submit"
                        >
                            Оформить подписку
                        </button>
                    </form>
                </div>
            </div>
        );
    }
}

export default Subscriptions;