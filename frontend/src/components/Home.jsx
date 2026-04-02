import React, {useEffect, useState} from "react";
import axios from 'axios';
import "./Home.css"
import {Link} from "react-router-dom";
import usFlag from "../assets/USD.png"
import euFlag from "../assets/EUR.png"
import ruFlag from "../assets/RUB.png"

function LatestNews() {
    const [news, setNews] = useState([]);

    useEffect(() => {
        const fetchNews = async () => {
            try {
                const response = await axios.get('http://localhost:8000/api/news/', {
                    params: {
                        limit: 7,
                        hasImage: true,
                    }
                });
                setNews(response.data.results);
            } catch (error) {
                console.error('Ошибка загрузки новостей:', error);
            }
        };

        fetchNews();
    }, []);

    if (!news.length) {
        return <div className="latest-news">Loading...</div>;
    }

    const [firstNews, secondNews, ...otherNews] = news;

    return (
        <div className="latest-news">
            <h1>Последние новости</h1>
            <Link to={`/news/article/${firstNews.id}`} className="big-news">
                <div className="big-news-title">
                    <span>{secondNews.title}</span>
                    <span className="big-news-date">{new Date(secondNews.published_at).toLocaleString('ru-RU', {
                        day: 'numeric',
                        month: 'short',
                        hour: '2-digit',
                        minute: '2-digit'
                    })}</span>
                </div>
                <div className="big-news-image">
                    <img src={secondNews.image_url} alt={secondNews.title} className="big-img"/>
                    <div className="big-news-gradient"></div>
                </div>
            </Link>
            {otherNews.map((item) => (
                <Link to={`/news/article/${item.id}`} className="small-news">
                    <div className="div-small-img">
                        <img src={item.image_url} alt={item.title} className="small-img"/>
                    </div>
                    <span className="small-news-title">{item.title}</span>
                    <span className="small-news-date">{new Date(item.published_at).toLocaleString('ru-RU', {
                        day: 'numeric',
                        month: 'short',
                        hour: '2-digit',
                        minute: '2-digit'
                    })}</span>
                </Link>
            ))}
        </div>
    )
}

function LatestEconomicsData() {
    const [rufygdpg, set_rufygdpg] = useState()
    const [eufygdpg, set_eufygdpg] = useState()
    const [usfygdpg, set_usfygdpg] = useState()
    const [ruur, set_ruur] = useState()
    const [euur, set_euur] = useState()
    const [usur, set_usur] = useState()
    const [ruiryy, set_ruiryy] = useState()
    const [euiryy, set_euiryy] = useState()
    const [usiryy, set_usiryy] = useState()
    const [ruintr, set_ruintr] = useState()
    const [euintr, set_euintr] = useState()
    const [usintr, set_usintr] = useState()

    useEffect(() => {
        const fetchMacro = async () => {
            try {
                const response_ruintr = await axios.get(`http://localhost:8000/api/macroeconomiccurrency/?limit=1&indicator=RUINTR`)
                const response_euintr = await axios.get(`http://localhost:8000/api/macroeconomiccurrency/?limit=1&indicator=EUINTR`)
                const response_usintr = await axios.get(`http://localhost:8000/api/macroeconomiccurrency/?limit=1&indicator=USINTR`)

                const response_ruur = await axios.get(`http://localhost:8000/api/macroeconomiccurrency/?limit=1&indicator=RUUR`)
                const response_euur = await axios.get(`http://localhost:8000/api/macroeconomiccurrency/?limit=1&indicator=EUUR`)
                const response_usur = await axios.get(`http://localhost:8000/api/macroeconomiccurrency/?limit=1&indicator=USUR`)

                const response_ruiryy = await axios.get(`http://localhost:8000/api/macroeconomiccurrency/?limit=1&indicator=RUIRYY`)
                const response_euiryy = await axios.get(`http://localhost:8000/api/macroeconomiccurrency/?limit=1&indicator=EUIRYY`)
                const response_usiryy = await axios.get(`http://localhost:8000/api/macroeconomiccurrency/?limit=1&indicator=USIRYY`)

                const response_rufygdpg = await axios.get(`http://localhost:8000/api/macroeconomiccurrency/?limit=1&indicator=RUFYGDPG`)
                const response_eufygdpg = await axios.get(`http://localhost:8000/api/macroeconomiccurrency/?limit=1&indicator=EUFYGDPG`)
                const response_usfygdpg = await axios.get(`http://localhost:8000/api/macroeconomiccurrency/?limit=1&indicator=USFYGDPG`)

                set_ruintr(response_ruintr.data.results[0])
                set_euintr(response_euintr.data.results[0])
                set_usintr(response_usintr.data.results[0])

                set_ruur(response_ruur.data.results[0])
                set_euur(response_euur.data.results[0])
                set_usur(response_usur.data.results[0])

                set_ruiryy(response_ruiryy.data.results[0])
                set_euiryy(response_euiryy.data.results[0])
                set_usiryy(response_usiryy.data.results[0])

                set_rufygdpg(response_rufygdpg.data.results[0])
                set_eufygdpg(response_eufygdpg.data.results[0])
                set_usfygdpg(response_usfygdpg.data.results[0])
            } catch (error) {
                console.error('Ошибка загрузки новостей:', error);
            }
        };

        fetchMacro();
    }, []);

    console.log(ruur)

    return (
        <div className="latest-economics-data">
            {usfygdpg === undefined ? null :
                <>
                    <h1>Экономика</h1>
                    <div className='macro-items'>
                        <div className="item-title">
                            <span className="just-left">Страна</span>
                            <span>Показатель</span>
                            <span>Значение</span>
                        </div>
                        <Link to="/economy/additional/russian-federation/RUINTR">
                            <div className="item">
                                <span className="just-left"><img src={ruFlag} /><span>Россия</span></span>
                                <span>{ruintr.indicator}</span>
                                <span>{ruintr.value}%</span>
                            </div>
                        </Link>
                        <Link to="/economy/additional/russian-federation/RUIRYY">
                            <div className="item">
                                <span className="just-left"><img src={ruFlag} /><span>Россия</span></span>
                                <span>{ruiryy.indicator}</span>
                                <span>{ruiryy.value}%</span>
                            </div>
                        </Link>
                        <Link to="/economy/additional/russian-federation/RUFYGDPG">
                            <div className="item">
                                <span className="just-left"><img src={ruFlag} /><span>Россия</span></span>
                                <span>{rufygdpg.indicator}</span>
                                <span>{rufygdpg.value}%</span>
                            </div>
                        </Link>
                        <Link to="/economy/additional/russian-federation/RUUR">
                            <div className="item">
                                <span className="just-left"><img src={ruFlag} /><span>Россия</span></span>
                                <span>{ruur.indicator}</span>
                                <span>{ruur.value}%</span>
                            </div>
                        </Link>
                        <Link to="/economy/additional/united-states/USINTR">
                            <div className="item">
                                <span className="just-left"><img src={usFlag} /><span>США</span></span>
                                <span>{usintr.indicator}</span>
                                <span>{usintr.value}%</span>
                            </div>
                        </Link>
                        <Link to="/economy/additional/united-states/USIRYY">
                            <div className="item">
                                <span className="just-left"><img src={usFlag} /><span>США</span></span>
                                <span>{usiryy.indicator}</span>
                                <span>{usiryy.value}%</span>
                            </div>
                        </Link>
                        <Link to="/economy/additional/united-states/USFYGDPG">
                            <div className="item">
                                <span className="just-left"><img src={usFlag} /><span>США</span></span>
                                <span>{usfygdpg.indicator}</span>
                                <span>{usfygdpg.value}%</span>
                            </div>
                        </Link>
                        <Link to="/economy/additional/united-states/USUR">
                            <div className="item">
                                <span className="just-left"><img src={usFlag} /><span>США</span></span>
                                <span>{usur.indicator}</span>
                                <span>{usur.value}%</span>
                            </div>
                        </Link>
                        <Link to="/economy/additional/european-union/EUINTR">
                            <div className="item">
                                <span className="just-left"><img src={euFlag} /><span>Еврозона</span></span>
                                <span>{euintr.indicator}</span>
                                <span>{euintr.value}%</span>
                            </div>
                        </Link>
                        <Link to="/economy/additional/european-union/EUIRYY">
                            <div className="item">
                                <span className="just-left"><img src={euFlag} /><span>Еврозона</span></span>
                                <span>{euiryy.indicator}</span>
                                <span>{euiryy.value}%</span>
                            </div>
                        </Link>
                        <Link to="/economy/additional/european-union/EUFYGDPG">
                            <div className="item">
                                <span className="just-left"><img src={euFlag} /><span>Еврозона</span></span>
                                <span>{eufygdpg.indicator}</span>
                                <span>{eufygdpg.value}%</span>
                            </div>
                        </Link>
                        <Link to="/economy/additional/european-union/EUUR">
                            <div className="item">
                                <span className="just-left"><img src={euFlag} /><span>Еврозона</span></span>
                                <span>{euur.indicator}</span>
                                <span>{euur.value}%</span>
                            </div>
                        </Link>
                    </div>
                </>
            }
        </div>
    )
}

function LatestPairData() {
    const [usdrub, set_usdrub] = useState()
    const [eurusd, set_eurusd] = useState()
    const [eurrub, set_eurrub] = useState()

    useEffect(() => {
        const fetchPairs = async () => {
            try {
                const responseUSDRUB = await axios.get(`http://localhost:8000/api/historical/1/?limit=1`)
                const responseEURUSD = await axios.get(`http://localhost:8000/api/historical/3/?limit=1`)
                const responseEURRUB = await axios.get(`http://localhost:8000/api/historical/2/?limit=1`)
                set_usdrub(responseUSDRUB.data[0])
                set_eurusd(responseEURUSD.data[0])
                set_eurrub(responseEURRUB.data[0])
            } catch (error) {
                console.error('Ошибка загрузки новостей:', error);
            }
        };

        fetchPairs();
    }, []);

    return (
        <div className="latest-pair-data">
            {usdrub === undefined || eurusd === undefined || eurrub === undefined ? null :
                <>
                    <h1>Рынок</h1>
                    <div className="latest-item">
                        <div className="item-title">
                            <span className="just-left">Имя пары</span>
                            <span>Последнее</span>
                            <span>Максимум</span>
                            <span>Минимум</span>
                            <span>Изменение</span>
                            <span>Изменение %</span>
                        </div>
                        <Link to="/currency/preview/EURUSD">
                            <div className="item">
                                <span className="just-left"><span className="span-img"><span className="first-img"><img src={euFlag}/></span><img className="second-img" src={usFlag}/></span><span>Евро/Доллар США</span></span>
                                {eurusd.close > eurusd.open ?
                                    <span className="green">{eurusd.close.toFixed(4)}</span>
                                    :
                                    <span className="red">{eurusd.close.toFixed(4)}</span>
                                }
                                <span>{eurusd.high.toFixed(4)}</span>
                                <span>{eurusd.low.toFixed(4)}</span>
                                {eurusd.change_value > 0 ?
                                    <span className="green">+{eurusd.change_value.toFixed(4)}</span>
                                    :
                                    <span className="red">{eurusd.change_value.toFixed(4)}</span>
                                }
                                {eurusd.change_percent > 0 ?
                                    <span className="green">+{eurusd.change_percent.toFixed(2)}</span>
                                    :
                                    <span className="red">{eurusd.change_percent.toFixed(2)}</span>
                                }
                            </div>
                        </Link>
                        <Link to="/currency/preview/EURRUB">
                            <div className="item">
                                <span className="just-left"><span className="span-img"><span className="first-img"><img src={euFlag}/></span><img className="second-img" src={ruFlag}/></span><span>Евро/Российский рубль</span></span>
                                {eurrub.close > eurrub.open ?
                                    <span className="green">{eurrub.close.toFixed(4)}</span>
                                    :
                                    <span className="red">{eurrub.close.toFixed(4)}</span>
                                }
                                <span>{eurrub.high.toFixed(4)}</span>
                                <span>{eurrub.low.toFixed(4)}</span>
                                {eurrub.change_value > 0 ?
                                    <span className="green">+{eurrub.change_value.toFixed(4)}</span>
                                    :
                                    <span className="red">{eurrub.change_value.toFixed(4)}</span>
                                }
                                {eurrub.change_percent > 0 ?
                                    <span className="green">+{eurrub.change_percent.toFixed(2)}</span>
                                    :
                                    <span className="red">{eurrub.change_percent.toFixed(2)}</span>
                                }
                            </div>
                        </Link>
                        <Link to="/currency/preview/USDRUB">
                            <div className="item">
                                <span className="just-left"><span className="span-img"><span className="first-img"><img src={usFlag}/></span><img className="second-img" src={ruFlag}/></span><span>Доллар США/Российский рубль</span></span>
                                {usdrub.close > usdrub.open ?
                                    <span className="green">{usdrub.close.toFixed(4)}</span>
                                    :
                                    <span className="red">{usdrub.close.toFixed(4)}</span>
                                }
                                <span>{usdrub.high.toFixed(4)}</span>
                                <span>{usdrub.low.toFixed(4)}</span>
                                {usdrub.change_value > 0 ?
                                    <span className="green">+{usdrub.change_value.toFixed(4)}</span>
                                    :
                                    <span className="red">{usdrub.change_value.toFixed(4)}</span>
                                }
                                {usdrub.change_percent > 0 ?
                                    <span className="green">+{usdrub.change_percent.toFixed(2)}</span>
                                    :
                                    <span className="red">{usdrub.change_percent.toFixed(2)}</span>
                                }
                            </div>
                        </Link>
                    </div>
                </>
            }
        </div>
    )
}

function Home() {

    return (
        <div className="content">
            <div className="home">
                <LatestNews />
                <LatestEconomicsData />
                <LatestPairData />
            </div>
        </div>
    );
}

export default Home;