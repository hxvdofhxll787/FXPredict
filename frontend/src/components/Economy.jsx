import React, { useEffect, useState } from "react";
import "./Economy.css";
import { Link, useParams } from "react-router-dom";
import axios from "axios";
import EconomyChart from "./EconomyChart";
import usFlag from "../assets/USD.png"
import euFlag from "../assets/EUR.png"
import ruFlag from "../assets/RUB.png"

function Economy() {
    const { param, indicator } = useParams();
    const [data, setData] = useState([]);
    const [filterRange, setFilterRange] = useState("all");
    const [intr, setIntr] = useState("")
    const [iryy, setIryy] = useState("")
    const [ur, setUr] = useState("")
    const [fygdpg, setFygdpg] = useState("")

    const param_split = param.split("-");
    const country_code = param_split[0][0].toUpperCase() + param_split[1][0].toUpperCase();

    let country = [];
    if (param === "russian-federation") country = ["Россия", "RU", ruFlag];
    if (param === "united-states") country = ["США", "US", usFlag];
    if (param === "european-union") country = ["Европейский союз", "EU", euFlag];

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
                const first_intr = await axios.get(
                    `http://localhost:8000/api/macroeconomiccurrency/?indicator=${country[1]}INTR&t=${Date.now()}`, {
                    params: {
                        limit: 1,
                    }
                });
                const first_iryy = await axios.get(
                    `http://localhost:8000/api/macroeconomiccurrency/?indicator=${country[1]}IRYY&t=${Date.now()}`, {
                    params: {
                        limit: 1,
                    }
                });
                const first_ur = await axios.get(
                    `http://localhost:8000/api/macroeconomiccurrency/?indicator=${country[1]}UR&t=${Date.now()}`, {
                    params: {
                        limit: 1,
                    }
                });
                const first_fygdpg = await axios.get(
                    `http://localhost:8000/api/macroeconomiccurrency/?indicator=${country[1]}FYGDPG&t=${Date.now()}`, {
                    params: {
                        limit: 1,
                    }
                });
                setData(response.data.results);
                setIntr(first_intr.data.results);
                setIryy(first_iryy.data.results);
                setUr(first_ur.data.results);
                setFygdpg(first_fygdpg.data.results);
            } catch (error) {
                console.error("Ошибка загрузки данных:", error);
            }
        };

        fetchData();
    }, [indicator]);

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
            <div className="economy">
                <div className="breadcrumbs">
                    <Link to="/">Главная</Link>
                    <span>/</span>
                    <span>Экономические показатели - {country[0]}</span>
                </div>
                <h1>Экономические показатели - {country[0]}</h1>
                <div className="economy-indicators">
                    <Link
                        to={`/economy/${param}/${country_code === "RF" ? "RU" : country_code}INTR`}
                        className={
                            indicator === `${country_code === "RF" ? "RU" : country_code}INTR`
                                ? "indicator-active"
                                : "indicator-inactive"
                        }
                    >
                        <img src={country[2]} />
                        <span>Ключевая ставка</span>
                        <span className="fs-13">
                            Последнее значение: {intr.length === 0 ? null : intr[0].value + "%"}
                        </span>
                    </Link>
                    <Link
                        to={`/economy/${param}/${country_code === "RF" ? "RU" : country_code}IRYY`}
                        className={
                            indicator === `${country_code === "RF" ? "RU" : country_code}IRYY`
                                ? "indicator-active"
                                : "indicator-inactive"
                        }
                    >
                        <img src={country[2]} />
                        <span>Уровень инфляции (г/г)</span>
                        <span className="fs-13">
                            Последнее значение: {iryy.length === 0 ? null : iryy[0].value + "%"}
                        </span>
                    </Link>
                    <Link
                        to={`/economy/${param}/${country_code === "RF" ? "RU" : country_code}FYGDPG`}
                        className={
                            indicator === `${country_code === "RF" ? "RU" : country_code}FYGDPG`
                                ? "indicator-active"
                                : "indicator-inactive"
                        }
                    >
                        <img src={country[2]} />
                        <span>Рост ВВП</span>
                        <span className="fs-13">
                            Последнее значение: {fygdpg.length === 0 ? null : fygdpg[0].value + "%"}
                        </span>
                    </Link>
                    <Link
                        to={`/economy/${param}/${country_code === "RF" ? "RU" : country_code}UR`}
                        className={
                            indicator === `${country_code === "RF" ? "RU" : country_code}UR`
                                ? "indicator-active"
                                : "indicator-inactive"
                        }
                    >
                        <img src={country[2]} />
                        <span>Уровень безработицы</span>
                        <span className="fs-13">
                            Последнее значение: {ur.length === 0 ? null : ur[0].value + "%"}
                        </span>
                    </Link>
                </div>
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
                    <Link to={`/economy/additional/${param}/${indicator}`} className="additional" style={{ marginLeft: 'auto' }}>Дополнительно</Link>
                </div>
                <div className="economy-country">
                    <h1>Страны</h1>
                    <div>
                        <Link to={`/economy/russian-federation/RU${indicator.slice(2)}`} className={
                            indicator === `RU${indicator.slice(2)}`
                                ? "сountry-active"
                                : "сountry-inactive"
                        }
                        >
                            Россия
                        </Link>
                        <Link to={`/economy/united-states/US${indicator.slice(2)}`} className={
                            indicator === `US${indicator.slice(2)}`
                                ? "сountry-active"
                                : "сountry-inactive"
                        }
                        >
                            США
                        </Link>
                        <Link to={`/economy/european-union/EU${indicator.slice(2)}`} className={
                            indicator === `EU${indicator.slice(2)}`
                                ? "сountry-active"
                                : "сountry-inactive"
                        }
                        >
                            Европейский союз
                        </Link>
                    </div>
                </div>
            </div>
        </div>
    );
}

export default Economy