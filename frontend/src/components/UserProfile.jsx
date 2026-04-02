import React, {useEffect, useState} from "react";
import {Link} from "react-router-dom";
import "./UserProfile.css"
import axios from "axios";
import {useSelector} from "react-redux";
import {toast} from "react-toastify";

function UserProfile() {
    const [subscriptionsUser, setSubscriptionsUser] = useState([])

    const { user } = useSelector((state) => state.auth)

    console.log(user)

    const handleCancelSubscription = async () => {
        try {
            const activeSubscription = subscriptionsUser.find(sub => sub.status === 'active');
            if (!activeSubscription) {
                toast.error('Активная подписка не найдена', {className: 'toast-error'});
            }

            await axios.patch(
                `http://localhost:8000/api/user-subscriptions/${activeSubscription.id}/`,
                { status: 'inactive' },
                {
                    headers: {
                        'Authorization': `Bearer ${user.access}`,
                        'Content-Type': 'application/json'
                    }
                }
            );

            const responseSub = await axios.get(`http://localhost:8000/api/subscriptionsuser/?id_user=${userInfo.id}&status=active`)
            localStorage.setItem("userSub", JSON.stringify(responseSub.data))

            location.reload()
            toast.success('Подписка успешно отключена!', {className: 'toast-success'});
        } catch (error) {
            console.error('Ошибка отключения подписки:', error);
            toast.error('Произошла ошибка при отключении подписки', {className: 'toast-error'});
        }
    };


    const getUserInfo = () => {
        const userInfo = localStorage.getItem("userInfo")

        if (userInfo) {
            return JSON.parse(userInfo)
        }

        return null
    }

    const userInfo = getUserInfo()

    useEffect(() => {
        const fetchSubscriptionsUser = async () => {
            try {
                const response = await axios.get(`http://localhost:8000/api/subscriptionsuser/?id_user=${userInfo?.id}`)
                setSubscriptionsUser(response.data.results);
            } catch (error) {
                console.error('Ошибка загрузки подписок пользователя', error);
            }
        };

        fetchSubscriptionsUser();
    }, []);

    const getUserSubInfo = () => {
        const userSubInfo = localStorage.getItem("userSub")

        if (userSubInfo) {
            return JSON.parse(userSubInfo)
        }

        return null
    }

    const userSubInfo = getUserSubInfo()

    return (
        <div className="content">
            <div className="user-profile">
                <div className="breadcrumbs">
                    <Link to="/">Главная</Link>
                    <span>/</span>
                    <span>Профиль</span>
                </div>
                <div className="user-info">
                    <div className="avatar">
                        { userInfo?.first_name?.[0]?.toUpperCase() || "" }
                    </div>
                    <div className="full-name">
                        { userInfo?.first_name } { userInfo?.last_name }
                    </div>
                    <div className="email">
                        <strong>Email:</strong> { userInfo?.email }
                    </div>
                    <div className="date-joined">
                        <strong>Дата создания аккаунта:</strong> {new Date(userInfo?.date_joined).toLocaleString('ru-RU', {
                            day: 'numeric',
                            month: 'short',
                            year: 'numeric'
                        })}
                    </div>
                    {userSubInfo.count === 0 ? (
                        <>
                            <div className="status-subscription">
                                <div className="not-subcription"></div>
                                <strong>Нет FXPredict Premium</strong>
                            </div>
                        </>
                    ) : (
                        <>
                            <div className="status-subscription">
                                <div className="yes-subcription"></div>
                                <strong>Есть FXPredict Premium</strong>
                            </div>
                        </>
                    )}
                </div>
                <div className="personal-info">
                    <h1>ЛИЧНЫЕ ДАННЫЕ</h1>
                    <h3>Здесь вы можете изменить свои личные данные</h3>
                    <span>Email</span>
                    <button className="user-info-change-btn">Изменить Email</button>
                    <span>Пароль</span>
                    <button className="user-info-change-btn">Изменить пароль</button>
                </div>
                <div className="subscription-info">
                    <div className="subscription">
                        <h1>FXPredict Premium</h1>
                        {userSubInfo.count === 0 ? (
                            <>
                                <h3>У вас сейчас нет активной подписки</h3>
                                <Link to="/subscriptions">Оформить подписку</Link>
                            </>
                        ) : (
                            <>
                                <h3>У вас есть FXPredict Premium</h3>
                                <h3>Ваш план: {userSubInfo.results[0].id_subscription === 1 ? 'Ежемесячная' : 'Ежегодная'}</h3>
                                <h3>Следующий платеж: {new Date(userSubInfo.results[0].end_date).toLocaleString('ru-RU', {day: 'numeric', month: 'numeric', year: 'numeric'})}</h3>
                                <button onClick={handleCancelSubscription} >Отключить FXPredict Premium</button>
                            </>
                        )}
                    </div>
                    <div className="purchase-history">
                        <h1>ИСТОРИЯ ПОКУПОК</h1>
                        {subscriptionsUser.length === 0 ? (
                            <span>История покупок пустая</span>
                        ) : (
                            <>
                                <div className="purchase-history-item purchase-history-item-title">
                                    <span>План подписки</span>
                                    <span>Дата оплаты</span>
                                    <span>Действует до</span>
                                    <span>Статус</span>
                                </div>
                                {subscriptionsUser.map((item) => (
                                    <div className="purchase-history-item" key={item.id}>
                                        <span>{item.id_subscription === 'yearly' ? 'Ежегодная' : "Ежемесячная"}</span>
                                        <span>{new Date(item.start_date).toLocaleString('ru-RU', {day: 'numeric', month: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit'})}</span>
                                        <span>{new Date(item.end_date).toLocaleString('ru-RU', {day: 'numeric', month: 'numeric', year: 'numeric'})}</span>
                                        <span className={item.status}>{item.status === 'active' ? 'Активна' : 'Не активна'}</span>
                                    </div>
                                ))}
                            </>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}

export default UserProfile;