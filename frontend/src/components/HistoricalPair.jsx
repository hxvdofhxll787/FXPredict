import React, { useEffect, useRef, useState } from 'react';
import * as echarts from 'echarts';
import axios from 'axios';
import {Link, useLocation, useParams} from 'react-router-dom';
import "./CurrencyChart.css"
import {IoIosArrowDown} from "react-icons/io";
import {debounce} from "chart.js/helpers";
import usFlag from "../assets/USD.png"
import euFlag from "../assets/EUR.png"
import ruFlag from "../assets/RUB.png"
import { FaArrowRight } from "react-icons/fa";
import { LuArrowDownToLine } from "react-icons/lu";

const Historical = () => {
    const { currency_pair } = useParams();
    const chartRef = useRef(null);
    const wsRef = useRef(null);
    const [data, setData] = useState({});
    const [pair, setPair] = useState([])
    const [open, setOpen] = useState()
    const [changeValue, setChangeValue] = useState()
    const [changePrecent, setChangePrecent] = useState()
    const [high, setHigh] = useState()
    const [low, setLow] = useState()
    const [beforeClose, setBeforeClose] = useState()
    const [changeSevenDays, setChangeSevenDays] = useState()
    const [changeSevenDaysPercent, setChangeSevenDaysPercent] = useState()
    const [changeThirtyDays, setChangeThirtyDays] = useState()
    const [changeThirtyDaysPercent, setChangeThirtyDaysPercent] = useState()
    const [isOpen, setIsOpen] = useState(false)
    const [firstTitle, setFirstTitle] = useState('')
    const [secondTitle, setSecondTitle] = useState('')
    const [technicalIndicators, setTechnicalIndicators] = useState({})
    const [technicalIndicatorsBefore, setTechnicalIndicatorsBefore] = useState({})
    const [close, setClose] = useState()
    const [startDate, setStartDate] = useState(getDateDaysAgo(30))
    const [endDate, setEndDate] = useState(getCurrentDate())
    const [filteredData, setFilteredData] = useState([])
    const [originalData, setOriginalData] = useState([])
    const [max, setMax] = useState([])
    const [min, setMin] = useState([])
    const [average, setAverage] = useState([])
    const [difference, setDifference] = useState([])

    function getCurrentDate() {
        return new Date().toISOString().split('T')[0];
    }

    function getDateDaysAgo(days) {
        const date = new Date();
        date.setDate(date.getDate() - days);
        return date.toISOString().split('T')[0];
    }

    const currency_pair_full = currency_pair.slice(0,3) + "/" + currency_pair.slice(3)

    const currency_id = {
        "USDRUB": 1,
        "EURRUB": 2,
        "EURUSD": 3,
    };

    const connectWebSocket = () => {
        console.log('Attempting WebSocket connection...');
        wsRef.current = new WebSocket('ws://localhost:8000/ws/currency/');
        wsRef.current.onopen = () => {
            console.log('WebSocket connected');
        };
        wsRef.current.onmessage = (event) => {
            console.log('WebSocket message:', event.data);
            const message = JSON.parse(event.data);
            if (message.type === 'candle_update') {
                const newCandle = message.data;
                setData(prev => {
                    const updated = { ...prev };
                    const candles = prev[newCandle.symbol] || [];
                    const existingIndex = candles.findIndex(c => c[0] === newCandle.timestamp);
                    if (existingIndex >= 0) {
                        candles[existingIndex] = [
                            newCandle.timestamp,
                            newCandle.open,
                            newCandle.close,
                            newCandle.low,
                            newCandle.high,
                            newCandle.change_value,
                            newCandle.change_percent,
                      ];
                    } else {
                        candles.push([
                            newCandle.timestamp,
                            newCandle.open,
                            newCandle.close,
                            newCandle.low,
                            newCandle.high,
                            newCandle.change_value,
                            newCandle.change_percent,
                        ]);
                    }
                    updated[newCandle.symbol] = candles;
                    if (currency_pair && newCandle.symbol === (currency_pair.slice(3) + '/' + currency_pair.slice(0,3))) {
                        updateChart(updated[newCandle.symbol]);
                    }
                    return updated;
                });
            } else if (message.type === 'ping') {
                console.log('Received ping');
            }
        };
        wsRef.current.onclose = (event) => {
            console.log(`WebSocket closed, code: ${event.code}, reason: ${event.reason}`);
            console.log('Reconnecting in 3 seconds...');
            setTimeout(connectWebSocket, 3000);
        };
        wsRef.current.onerror = (error) => {
            console.error('WebSocket error:', error);
        };
    };

  // Загрузка всех исторических данных
    useEffect(() => {
        axios.get(`http://localhost:8000/api/historical/${currency_id[currency_pair]}/`)
        .then(response => {
            const candles = response.data;
            setOpen(candles[candles.length - 1].open)
            setClose(candles[candles.length - 1].close)
            setChangeValue(candles[candles.length - 1].change_value)
            setChangePrecent(candles[candles.length - 1].change_percent)
            setHigh(candles[candles.length - 1].high)
            setLow(candles[candles.length - 1].low)
            setBeforeClose(candles[candles.length - 2].close)
            setChangeSevenDays(candles[candles.length - 1].close - candles[candles.length - 8].close)
            setChangeSevenDaysPercent((candles[candles.length - 1].close - candles[candles.length - 8].close) / candles[candles.length - 1].close * 100)
            setChangeThirtyDays(candles[candles.length - 1].close - candles[candles.length - 31].close)
            setChangeThirtyDaysPercent((candles[candles.length - 1].close - candles[candles.length - 31].close) / candles[candles.length - 1].close * 100)
            filterData(candles, startDate, endDate)
            setOriginalData(candles)
            setData(prev => {
                const newData = { ...prev };
                newData[currency_pair_full] = candles.map(candle => [
                    candle.timestamp,
                    candle.open,
                    candle.close,
                    candle.low,
                    candle.high,
                    candle.change_value,
                    candle.change_percent,
                ]);
                return newData;
            });
        })
        .catch(error => console.error('Error fetching historical data:', error));
    }, [currency_pair]);

    const filterData = (data, start, end) => {
        const filtered = data.filter(item => {
            const itemDate = item.timestamp.split('T')[0];
            return itemDate >= start && itemDate <= end;
        });
        setFilteredData(filtered.reverse());
        output(filtered)
    };

    const output = (data) => {
        let max = 0
        let min = 10000
        const count = data.length
        let sum = 0

        data.map(item => {
            if (item.close > max) max = item.close
            if (item.close < min) min = item.close

            sum += item.close
        })

        setMax(max.toFixed(4))
        setMin(min.toFixed(4))
        setAverage((sum / count).toFixed(4))
        setDifference((max - min).toFixed(4))
    }

    const handleApplyFilter = () => {
        if (originalData.length > 0) {
            filterData(originalData, startDate, endDate);
        }
    };

  // Подключение к WebSocket
    useEffect(() => {
        connectWebSocket();
        return () => {
            if (wsRef.current) {
                wsRef.current.close();
            }
        };
    }, []);

    useEffect(() => {
        const fetchData = async () => {
            try {
                const response = await axios.get(
                    `http://localhost:8000/api/currencies/`
                );
                setPair(response.data);
            } catch (error) {
                console.error("Ошибка загрузки пар:", error);
            }
        }

        fetchData()
    }, [])

    useEffect(() => {
        if (pair.length > 0) {
            const first = pair.find(item => item.char_code === currency_pair.slice(0,3));
            const second = pair.find(item => item.char_code === currency_pair.slice(3));

            if (first) setFirstTitle(first.name);
            if (second) setSecondTitle(second.name);
        }
    }, [pair, currency_pair]);

    const downloadCSV = () => {
        if (filteredData.length === 0) {
            alert('Нет данных для скачивания');
            return;
        }

        const headers = ['Дата', 'Открытие', 'Закрытие', 'Максимум', 'Минимум', 'Изменение', 'Изменение %'];

        const csvRows = [
            headers.join(','),
            ...filteredData.map(item => [
                `"${item.timestamp.split('T')[0]}"`,
                item.open.toFixed(4),
                item.close.toFixed(4),
                item.high.toFixed(4),
                item.low.toFixed(4),
                item.change_value.toFixed(4),
                item.change_percent.toFixed(2)
            ].join(','))
        ];

        const csvString = csvRows.join('\n');

        const blob = new Blob([csvString], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `${currency_pair}_historical_data_${startDate}_to_${endDate}.csv`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
    };

    return (
        <div className="content">
            <div className="currency-pair">
                <div className="breadcrumbs">
                    <Link to="/">Главная</Link>
                    <span>/</span>
                    <span>Исторические данные</span>
                    <span>/</span>
                    <span>{currency_pair}</span>
                </div>
                <div className="up">
                    <div className="flags">
                        <span><img className="first-flag" src={currency_pair.slice(0,3) === "EUR" ? euFlag : usFlag} /></span>
                        <img className="second-flag" src={currency_pair.slice(3) === "USD" ? usFlag : ruFlag} />
                    </div>
                    <div className="currency-pair-title">
                        <span>{firstTitle}</span>
                        <span>/</span>
                        <span>{secondTitle}</span>
                    </div>
                    <div className="additional-indicator-selector">
                        <button onClick={() => setIsOpen(!isOpen)} className={isOpen ? "selector-active" : ""}>
                        <span>
                            { currency_pair }
                        </span>
                            <span>
                            <IoIosArrowDown />
                        </span>
                        </button>
                        <nav className={isOpen ? "active" : ""}>
                            <ul>
                                <li className="li-title">Валютные пары</li>
                                <Link to='#' className="select-link"><li className="select-li">{currency_pair}</li></Link>
                                {Object.entries(currency_id).map(([pair, id]) => (
                                    id === currency_id[currency_pair] ? null :
                                        (<Link
                                                key={id}
                                                to={`/currency/${pair}`}
                                                onClick={() => setOpen(!isOpen)}
                                            >
                                                <li className="link">{pair}</li>
                                            </Link>
                                        )
                                ))}
                            </ul>
                        </nav>
                    </div>
                </div>
                <div className="currency-pair-info">
                    {data[currency_pair_full] === undefined ? null :
                        <>
                            <div>
                                <p>Цена открытия</p>
                                <span>
                                        <span>{open.toFixed(4)}</span>
                                    {changeValue > 0 ?
                                        <span className="green">+{changeValue.toFixed(4)}</span>
                                        :
                                        <span className="red">{changeValue.toFixed(4)}</span>
                                    }
                                    {changePrecent > 0 ?
                                        <span className="green">+{changePrecent.toFixed(2)}%</span>
                                        :
                                        <span className="red">{changePrecent.toFixed(2)}%</span>
                                    }
                                    </span>
                            </div>
                            <div>
                                <p>Дневной диапазон</p>
                                <span>
                                        <span>{low.toFixed(4)}</span>
                                        <span>—</span>
                                        <span>{high.toFixed(4)}</span>
                                    </span>
                            </div>
                            <div>
                                <p>Цена предыдущего закрытия</p>
                                <span>
                                        {beforeClose.toFixed(4)}
                                    </span>
                            </div>
                            <div>
                                <p>Изменения за 7 дней</p>
                                <span>
                                        <span>
                                            {changeSevenDays > 0 ? "+" + changeSevenDays.toFixed(4) : changeSevenDays.toFixed(4)}
                                        </span>
                                    {changeSevenDaysPercent > 0 ?
                                        <span className="green">+{changeSevenDaysPercent.toFixed(2)}%</span>
                                        :
                                        <span className="red">{changeSevenDaysPercent.toFixed(2)}%</span>
                                    }
                                    </span>
                            </div>
                            <div>
                                <p>Изменения за 30 дней</p>
                                <span>
                                        <span>
                                            {changeThirtyDays > 0 ? "+" + changeThirtyDays.toFixed(4) : changeThirtyDays.toFixed(4)}
                                        </span>
                                        <span>
                                            {changeThirtyDaysPercent > 0 ?
                                                <span className="green">+{changeThirtyDaysPercent.toFixed(2)}%</span>
                                                :
                                                <span className="red">{changeThirtyDaysPercent.toFixed(2)}%</span>
                                            }
                                        </span>
                                    </span>
                            </div>
                        </>
                    }
                </div>
                <div className="pair-menu">
                    <Link to={`/currency/preview/${currency_pair}`}>Обзор</Link>
                    <Link to="#" className='active'>Исторические данные</Link>
                </div>
                <div className="historical-data">
                    <h1>Исторические данные - {currency_pair}</h1>
                    <div className="form-historical">
                        <input type="Date" value={startDate} max={endDate} onChange={(e) => setStartDate(e.target.value)} />
                        <input type="Date" value={endDate} max={endDate} onChange={(e) => setEndDate(e.target.value)} />
                        <button onClick={handleApplyFilter}><FaArrowRight /> Применить</button>
                        <button onClick={downloadCSV} className="download"><LuArrowDownToLine /> Скачать</button>
                    </div>
                    <div className="output">
                        <span>Максимум: {max}</span>
                        <span>Минимум: {min}</span>
                        <span>Разница: {difference}</span>
                        <span>Среднее: {average}</span>
                    </div>
                    <div className="historical-view">
                        <div className="data-title">
                            <span className="left">Дата</span>
                            <span>Откр.</span>
                            <span>Закр.</span>
                            <span>Макс.</span>
                            <span>Мин.</span>
                            <span>Изм.</span>
                            <span>Изм. %</span>
                        </div>
                        {filteredData.map((item, index) => (
                            <div key={index} className="data-item">
                                <span className="left">{item.timestamp.split('T')[0]}</span>
                                <span>{item.open.toFixed(4)}</span>
                                {item.close > item.open ?
                                    <span className="green">{item.close.toFixed(4)}</span>
                                :
                                    <span className="red">{item.close.toFixed(4)}</span>
                                }
                                <span>{item.high.toFixed(4)}</span>
                                <span>{item.low.toFixed(4)}</span>
                                {item.change_value > 0 ?
                                    <span className="green">+{item.change_value.toFixed(2)}</span>
                                :
                                    <span className="red">{item.change_value.toFixed(2)}</span>
                                }
                                {item.change_percent > 0 ?
                                    <span className="green">+{item.change_percent.toFixed(2)}</span>
                                :
                                    <span className="red">{item.change_percent.toFixed(2)}</span>
                                }
                            </div>
                        ))}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Historical;