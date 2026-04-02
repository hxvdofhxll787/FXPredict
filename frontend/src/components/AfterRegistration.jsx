import React from "react";
import {Link} from "react-router-dom";
import "./AfterRegistration.css"

function AfterRegistration() {

    return (
        <div className="content">
            <div className="after_registration">
                <h2>
                    Вы успешно завершили регистрацию! Мы отправили вам письмо на вашу электронную почту для подтверждения. Пожалуйста, проверьте свой почтовый ящик.
                </h2><br /><br /><br />
                <Link to={"/"} className="link_to_head">
                    На главную страницу
                </Link>
            </div>
        </div>
    );
}

export default AfterRegistration;