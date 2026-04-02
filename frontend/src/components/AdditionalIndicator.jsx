import "./AdditionalIndicator.css";
import {Link, useParams} from "react-router-dom";
import React, {useEffect, useState} from "react";
import axios from "axios";
import {FaExternalLinkSquareAlt} from "react-icons/fa";
import EconomyChart from "./EconomyChart.jsx";
import { IoIosArrowDown } from "react-icons/io";
import usFlag from "../assets/USD.png"
import euFlag from "../assets/EUR.png"
import ruFlag from "../assets/RUB.png"

function AdditionalIndicator() {
    const { country, indicator } = useParams();
    const [data, setData] = useState([]);
    const [filterRange, setFilterRange] = useState("all");
    const [isOpen, setOpen] = useState(false)
    const [stats, setStats] = useState({
        max: { value: null, date: null },
        min: { value: null, date: null }
    });

    let country_filter = [];
    if (country === "russian-federation") country_filter = ["Россия", "России", ruFlag];
    if (country === "united-states") country_filter = ["США", "США", usFlag];
    if (country === "european-union") country_filter = ["Европейский союз", "Еврозоне", euFlag, "Еврозоны"];

    let indicator_filter = ""
    if (indicator.slice(2) === "INTR") indicator_filter = ["Ключевая ставка в", "%", "Ежедневно"]
    if (indicator.slice(2) === "IRYY") indicator_filter = ["Уровень инфляции (г/г) в", "%", "Ежемесячно"]
    if (indicator.slice(2) === "UR") indicator_filter = ["Уровень безработицы в", "%", "Ежемесячно"]
    if (indicator.slice(2) === "FYGDPG") indicator_filter = ["Рост ВВП", "%", "Год"]

    useEffect(() => {
        const fetchData = async () => {
            try {
                const response = await axios.get(
                    `http://localhost:8000/api/macroeconomiccurrency/?indicator=${indicator}&t=${Date.now()}`, {
                        params: {
                            limit: 200,
                        }
                    }
                );
                const data = response.data.results;
                setData(data);

                const sortedData = [...data].sort((a, b) =>
                    new Date(b.date) - new Date(a.date)
                );

                const maxValue = Math.max(...data.map(item => item.value));
                const maxEntry = sortedData.find(item => item.value === maxValue);

                const minValue = Math.min(...data.map(item => item.value));
                const minEntry = sortedData.find(item => item.value === minValue);

                setStats({
                    max: {
                        value: maxValue,
                        date: maxEntry.date
                    },
                    min: {
                        value: minValue,
                        date: minEntry.date
                    }
                });

            } catch (error) {
                console.error("Ошибка загрузки данных:", error);
            }
        };

        fetchData();
    }, [indicator, country]);

    let source = ''
    if (data.length !== 0) {
        if (data[0].source === 'Банк России') source = 'http://www.cbr.ru/'
    }

    const filterDataByRange = (data) => {
        if (filterRange === "all") return data;

        const currentDate = new Date(Date.now());
        let startDate;

        if (filterRange === "1year") {
            startDate = new Date(currentDate);
            startDate.setFullYear(currentDate.getFullYear() - 1);
        } else if (filterRange === "5years") {
            startDate = new Date(currentDate);
            startDate.setFullYear(currentDate.getFullYear() - 5);
        }

        return data.filter((item) => {
            const itemDate = new Date(item.date);
            return !isNaN(itemDate.getTime()) && itemDate >= startDate;
        });
    };

    const filteredData = filterDataByRange(data);

    return (
        <div className="content">
            <div className="additional-indicator">
                <div className="breadcrumbs">
                    <Link to="/">Главная</Link>
                    <span>/</span>
                    <Link to={`/economy/${country}/${indicator}`}>Экономические показатели - {country_filter[0]}</Link>
                    <span>/</span>
                    <span>{indicator}</span>
                </div>
                <h1><img src={`${country_filter[2]}`} /> {indicator_filter[0]} {indicator === "EUFYGDPG" ? country_filter[3] : country_filter[1]} - {indicator}</h1>
                <div className="additional-indicator-selector">
                    <button onClick={() => setOpen(!isOpen)} className={isOpen ? "selector-active" : ""}>
                        <span>
                            {country_filter[0] === "Европейский союз" ? "Еврозона" : country_filter[0]}
                        </span>
                        <span>
                             —
                        </span>
                        <span>
                            {indicator}
                        </span>
                        <span>
                            <IoIosArrowDown />
                        </span>
                    </button>
                    <nav className={isOpen ? "active" : ""}>
                        <ul>
                            <li className="li-title">СТРАНЫ</li>
                            <Link to='#' className="select-link"><li className="select-li">{country_filter[0] === "Европейский союз" ? "Европейский союз" : country_filter[0]}</li></Link>
                            {country_filter[0] === "Россия" ?
                                <Link to={`/economy/additional/united-states/US${indicator.slice(2)}`} onClick={() => setOpen(!isOpen)}><li className="link">США</li></Link>
                            :
                                <Link to={`/economy/additional/russian-federation/RU${indicator.slice(2)}`} onClick={() => setOpen(!isOpen)}><li className="link">Россия</li></Link>
                            }
                            {country_filter[0] === "США" || country_filter[0] === "Россия" ?
                                <Link to={`/economy/additional/european-union/EU${indicator.slice(2)}`} onClick={() => setOpen(!isOpen)}><li className="link">Европейский союз</li></Link>
                            :
                                <Link to={`/economy/additional/united-states/US${indicator.slice(2)}`} onClick={() => setOpen(!isOpen)}><li className="link">США</li></Link>
                            }
                        </ul>
                    </nav>
                </div>
                <div className="border"></div>
                <EconomyChart data={filteredData} filterRange={filterRange} />
                <div className="economy-filters">
                    {indicator.slice(2) == "FYGDPG" ? null :
                        <button
                            className={filterRange === "1year" ? "filter-active" : "filter-inactive"}
                            onClick={() => setFilterRange("1year")}
                        >
                            1 год
                        </button>
                    }
                    <button
                        className={filterRange === "5years" ? "filter-active" : "filter-inactive"}
                        onClick={() => setFilterRange("5years")}
                    >
                        5 лет
                    </button>
                    <button
                        className={filterRange === "all" ? "filter-active" : "filter-inactive"}
                        onClick={() => setFilterRange("all")}
                    >
                        За всё время
                    </button>
                </div>
                <div className="additional-indicator-info">
                    <h1>Основные данные</h1>
                    <div className="info">
                        <div>
                            <p>Последнее значение</p>
                            {data.length === 0 ? '—' :
                                <span>
                                    {data[0].value + indicator_filter[1]}
                                    {data[0].value - data[1].value === 0 ? "" :
                                        <span className={`${(data[0].value - data[1].value > 0 && indicator.slice(2) === "FYGDPG") || (data[0].value - data[1].value < 0 && indicator.slice(2) !== "FYGDPG") ? "green" : "red"}`}>
                                            {data[0].value - data[1].value > 0 ? "+" : null}
                                            {parseFloat((data[0].value - data[1].value).toFixed(2)).toString()}
                                        </span>
                                    }
                                </span>
                            }
                        </div>
                        <div>
                            <p>Дата последнего изменения</p>
                            <span>{data.length === 0 ? '—' : new Date(data[0].date).toLocaleString('ru-RU', {
                                day: 'numeric',
                                month: 'short',
                                year: 'numeric'
                            })}</span>
                        </div>
                        <div>
                            <p>Самое высокое значение</p>
                            <span className={`${indicator.slice(2) === "FYGDPG" ? "green" : "red"}`}>
                                {data.length === 0 ? '—' : stats.max.value + indicator_filter[1] + ' на момент ' + new Date(stats.max.date).toLocaleString('ru-RU', {
                                    day: 'numeric',
                                    month: 'short',
                                    year: 'numeric'
                                })}
                            </span>
                        </div>
                        <div>
                            <p>Самое низкое значение</p>
                            <span className={`${indicator.slice(2) !== "FYGDPG" ? "green" : "red"}`}>
                                {data.length === 0 ? '—' : stats.min.value + indicator_filter[1] + ' на момент ' + new Date(stats.min.date).toLocaleString('ru-RU', {
                                    day: 'numeric',
                                    month: 'short',
                                    year: 'numeric'
                                })}
                            </span>
                        </div>
                        <div>
                            <p>Частота</p>
                            <span>{indicator_filter[2]}</span>
                        </div>
                        <div>
                            <p>Единица измерения</p>
                            <span>{data.length === 0 ? '—' : indicator_filter[1]}</span>
                        </div>
                        <div>
                            <p>Период</p>
                            <span>{data.length === 0 ? '—' : '2014 — 2025 г.'}</span>
                        </div>
                        <div>
                            <p>Источник</p>
                            <span>{data.length === 0 ? '—' : <Link to={source}>{data[0].source} <FaExternalLinkSquareAlt /></Link>}</span>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}

export default AdditionalIndicator;