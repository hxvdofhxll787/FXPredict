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
import { IoTriangleSharp } from "react-icons/io5";

const CurrencyChart = () => {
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
    const [predictions, setPredictions] = useState({})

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
                console.log('Symbol check:', newCandle.symbol, currency_pair_full);
                if (newCandle.symbol !== currency_pair_full) return; // Проверяем соответствие пары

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

                    // Обновляем состояния
                    setOpen(newCandle.open);
                    setClose(newCandle.close);
                    setHigh(newCandle.high);
                    setLow(newCandle.low);
                    setChangeValue(newCandle.change_value);
                    setChangePrecent(newCandle.change_percent);

                    // Обновляем beforeClose, changeSevenDays, changeThirtyDays
                    const sortedCandles = candles.sort((a, b) => new Date(a[0]) - new Date(b[0]));
                    const latestIndex = sortedCandles.length - 1;
                    if (latestIndex >= 1) {
                        setBeforeClose(sortedCandles[latestIndex - 1][2]); // close предыдущей свечи
                    }
                    if (latestIndex >= 8) {
                        const sevenDaysClose = sortedCandles[latestIndex - 7][2];
                        setChangeSevenDays(newCandle.close - sevenDaysClose);
                        setChangeSevenDaysPercent((newCandle.close - sevenDaysClose) / newCandle.close * 100);
                    }
                    if (latestIndex >= 31) {
                        const thirtyDaysClose = sortedCandles[latestIndex - 30][2];
                        setChangeThirtyDays(newCandle.close - thirtyDaysClose);
                        setChangeThirtyDaysPercent((newCandle.close - thirtyDaysClose) / newCandle.close * 100);
                    }

                    updateChart(candles);
                    return updated;
                });

                // Запрашиваем обновлённые индикаторы
                axios.get(`http://localhost:8000/api/indicators/${currency_pair}/?limit=2`)
                    .then(response => {
                        setTechnicalIndicators(response.data[0] || {});
                        setTechnicalIndicatorsBefore(response.data[1] || {});
                    })
                    .catch(error => console.error('Error fetching indicators:', error));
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

    // Инициализация графика
    useEffect(() => {
        const chart = echarts.init(chartRef.current);
        const option = {
            animation: false,
            progressive: 500,
            progressiveThreshold: 3000,
            grid: {
                left: '0%',
                right: '1%',
                top: '1%',
                bottom: '5%',
                containLabel: true
            },
            axisPointer: {
                type: 'cross',
                crossStyle: {
                    color: '#131313',
                    width: 1,
                    type: 'dashed'
                },
                label: {
                    backgroundColor: '#131313',
                    color: '#fff'
                }
            },
            tooltip: {
                trigger: 'axis',
                renderMode: 'html',
                axisPointer: {
                    type: 'cross',
                    label: {
                        backgroundColor: '#131313',
                    }
                },
                position: function (pos, params, el, elRect, size) {
                    return [size.viewSize[0] - 1292, 10];
                },
                show: true,
                alwaysShowContent: true,
                confine: true,
                formatter: function(params) {
                    const data = params[0].data;
                    const isUp = data[1] <= data[2];
                    const color = isUp ? '#089981' : '#f23645';

                    const changeValue = data[5] !== undefined ?
                        (isUp ? '+' : '') + data[5].toFixed(4) : 'N/A';
                    const changePercent = data[6] !== undefined ?
                        (isUp ? '+' : '') + data[6].toFixed(2) + '%' : 'N/A';

                    return `
                        <div style="color: #131313; display: flex; gap: 20px; font-size: 13px;">
                            <span style="display: flex; gap: 6px;">
                                <span>
                                    <span>${firstTitle}</span>
                                    <span>/</span>
                                    <span>${secondTitle}</span>
                                </span>
                                <span>·</span>
                                <span>Дневной</span>
                                <span>·</span>
                                <span>${currency_pair}</span>
                            </span>
                            <span style="display: flex; gap: 6px;">
                                <span>ОТКР: <span style="color:${color};">${data[1].toFixed(4)}</span></span>
                                <span>МАКС: <span style="color:${color};">${data[4].toFixed(4)}</span></span>
                                <span>МИН: <span style="color:${color};">${data[3].toFixed(4)}</span></span>
                                <span>ЗАКР: <span style="color:${color};">${data[2].toFixed(4)}</span></span>
                                <span style="color:${color};">${changeValue}</span>
                                <span style="color:${color};">(${changePercent})</span>
                            </span>
                        </div>
                    `;
                },
                extraCssText: `
                    background: rgba(255,255,255,0.70) !important;
                    border: none !important;
                    box-shadow: none !important;
                    border-radius: 4px !important;
                    padding: 6px !important;
                    pointer-events: none !important;
                `,
            },
            xAxis: {
                type: 'category',
                data: [],
                splitLine: {
                    show: true,
                    lineStyle: {
                        color: '#b6b6b6',
                        opacity: 0.2
                    }
                },
                axisLabel: {
                    color: '#131313',
                    margin: 10,
                    formatter: function(value) {
                        const date = new Date(value);
                        return date.getDate();
                    }
                },
                axisPointer: {
                    label: {
                        formatter: function(params) {
                            const date = new Date(params.value);
                            return date.toLocaleDateString();
                        }
                    }
                },
            },
            yAxis: {
                type: 'value',
                scale: true,
                position: 'right',
                color: '#131313',
                interval: currency_pair === 'EURUSD' ? 0.02 : 1.0,
                maxInterval: currency_pair === 'EURUSD' ? 0.02 : 3.0,
                splitLine: {
                    show: true,
                    lineStyle: {
                        color: '#b6b6b6',
                        opacity: 0.2,
                    }
                },
                axisLabel: {
                    color: '#131313',
                    formatter: function(value) {
                        return value.toFixed(4);
                    },
                    margin: 10,
                },
                axisPointer: {
                    label: {
                        formatter: function(params) {
                            return params.value.toFixed(4);
                        }
                    }
                },
            },
            dataZoom: [
                { type: 'inside', start: 99, end: 100 },
            ],
            series: [{
                type: 'candlestick',
                data: [],
                dimensions: [
                    null,
                    'open',
                    'close',
                    'low',
                    'high',
                    'change_value',
                    'change_percent'
                ],
                itemStyle: {
                    color: '#089981',
                    color0: '#f23645',
                    borderColor: '#089981',
                    borderColor0: '#f23645',
                },
            }],
        };
        chart.setOption(option);

        const updateAxisLabel = debounce(() => {
            const zoomOption = chart.getOption();
            const start = zoomOption.dataZoom[0].start;
            const end = zoomOption.dataZoom[0].end;
            const dataCount = zoomOption.xAxis[0].data.length;
            const visibleCount = Math.round(dataCount * (end - start) / 100);

            let lastMonth = null;
            let lastYear = null;

            const formatter = function(value, index) {
                const date = new Date(value);
                if (visibleCount <= 60) {
                    return date.getDate();
                } else if (visibleCount <= 365) {
                    const monthYear = `${date.getMonth()}-${date.getFullYear()}`;
                    if (monthYear !== lastMonth) {
                        lastMonth = monthYear;
                        const months = ['Янв', 'Фев', 'Мар', 'Апр', 'Май', 'Июн', 'Июл', 'Авг', 'Сен', 'Окт', 'Ноя', 'Дек'];
                        return `${months[date.getMonth()]}`;
                    }
                    return '';
                } else {
                    const year = date.getFullYear();
                    if (year !== lastYear) {
                        lastYear = year;
                        return year;
                    }
                    return '';
                }
            };

            chart.setOption({
                xAxis: {
                    axisLabel: {
                        formatter: formatter
                    }
                }
            });
        }, 100);

        chart.on('dataZoom', updateAxisLabel);

        return () => chart.dispose();
    }, [currency_pair, firstTitle, secondTitle]);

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
                updateChart(newData[currency_pair_full]);
                return newData;
            });
        })
        .catch(error => console.error('Error fetching historical data:', error));
    }, [currency_pair]);

    // Подключение к WebSocket
    useEffect(() => {
        connectWebSocket();
        return () => {
            if (wsRef.current) {
                wsRef.current.close();
            }
        };
    }, []);

    // Обновление графика
    const updateChart = (chartData) => {
        const chart = echarts.getInstanceByDom(chartRef.current);
        if (chart) {
            chart.setOption({
                xAxis: { data: chartData.map(item => item[0]) },
                series: [{ data: chartData.map(item => [item[1], item[2], item[3], item[4], item[5], item[6]]) }],
            });
        }
    };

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

    useEffect(() => {
        const fetchData = async () => {
            try {
                const response = await axios.get(
                    `http://localhost:8000/api/indicators/${currency_pair}/?limit=2`
                );
                setTechnicalIndicators(response.data[0] || {});
                setTechnicalIndicatorsBefore(response.data[1] || {});
            } catch (error) {
                console.error("Ошибка загрузки технических индикаторов:", error);
            }
        }

        fetchData()
    }, [currency_pair])

    useEffect(() => {
        const fetchPredictions = async () => {
            try {
                const response = await axios.get(`http://localhost:8000/api/predictions/${currency_id[currency_pair]}/`)

                setPredictions(response.data)
            } catch (error) {
                console.error("Ошибка загрузки прогнозов:", error);
            }
        }

        fetchPredictions()
    }, [currency_pair_full])

    const getUserSubscription = () => {
        const userSubscription = localStorage.getItem("userSub")

        if (userSubscription) return JSON.parse(userSubscription)

        return null
    }

    const userSubscription = getUserSubscription()

    return (
        <div className="content">
            <div className="currency-pair">
                <div className="breadcrumbs">
                    <Link to="/">Главная</Link>
                    <span>/</span>
                    <span>Обзор</span>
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
                                                onClick={() => setIsOpen(!isOpen)}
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
                                        <span>{open?.toFixed(4) ?? 'N/A'}</span>
                                    {changeValue > 0 ?
                                        <span className="green">+{changeValue?.toFixed(4) ?? 'N/A'}</span>
                                        :
                                        <span className="red">{changeValue?.toFixed(4) ?? 'N/A'}</span>
                                    }
                                    {changePrecent > 0 ?
                                        <span className="green">+{changePrecent?.toFixed(2) ?? 'N/A'}%</span>
                                        :
                                        <span className="red">{changePrecent?.toFixed(2) ?? 'N/A'}%</span>
                                    }
                                    </span>
                            </div>
                            <div>
                                <p>Дневной диапазон</p>
                                <span>
                                        <span>{low?.toFixed(4) ?? 'N/A'}</span>
                                        <span>—</span>
                                        <span>{high?.toFixed(4) ?? 'N/A'}</span>
                                    </span>
                            </div>
                            <div>
                                <p>Цена предыдущего закрытия</p>
                                <span>
                                        {beforeClose?.toFixed(4) ?? 'N/A'}
                                    </span>
                            </div>
                            <div>
                                <p>Изменения за 7 дней</p>
                                <span>
                                        <span>
                                            {changeSevenDays > 0 ? "+" + (changeSevenDays?.toFixed(4) ?? 'N/A') : (changeSevenDays?.toFixed(4) ?? 'N/A')}
                                        </span>
                                    {changeSevenDaysPercent > 0 ?
                                        <span className="green">+{changeSevenDaysPercent?.toFixed(2) ?? 'N/A'}%</span>
                                        :
                                        <span className="red">{changeSevenDaysPercent?.toFixed(2) ?? 'N/A'}%</span>
                                    }
                                    </span>
                            </div>
                            <div>
                                <p>Изменения за 30 дней</p>
                                <span>
                                        <span>
                                            {changeThirtyDays > 0 ? "+" + (changeThirtyDays?.toFixed(4) ?? 'N/A') : (changeThirtyDays?.toFixed(4) ?? 'N/A')}
                                        </span>
                                        <span>
                                            {changeThirtyDaysPercent > 0 ?
                                                <span className="green">+{changeThirtyDaysPercent?.toFixed(2) ?? 'N/A'}%</span>
                                                :
                                                <span className="red">{changeThirtyDaysPercent?.toFixed(2) ?? 'N/A'}%</span>
                                            }
                                        </span>
                                    </span>
                            </div>
                        </>
                    }
                </div>
                <div className="pair-menu">
                    <Link to="#" className='active'>Обзор</Link>
                    <Link to={`/currency/historical/${currency_pair}`}>Исторические данные</Link>
                </div>
                <div className="middle">
                    <div className="technical-indicators">
                        {technicalIndicators.rsi === undefined || technicalIndicatorsBefore.rsi === undefined  ? null :
                            <>
                                <h1>Технический анализ</h1>
                                <div className="indicator-items">
                                    <div className="indicator-title">
                                        <span>Индикатор</span>
                                        <span className="right-just">Значение</span>
                                        <span className="right-just">Сигнал</span>
                                    </div>
                                    <div className="indicator-item">
                                        <span>SMA10</span>
                                        <span className="right-just">{technicalIndicators.sma_10?.toFixed(4) ?? 'N/A'}</span>
                                        {close === undefined || technicalIndicators.sma_10 === undefined || technicalIndicators.ema_10 === undefined ?
                                            <span className="right-just gray">N/A</span>
                                        :
                                            close > technicalIndicators.ema_10 && technicalIndicators.ema_10 > technicalIndicators.sma_10 ?
                                                <span className="right-just green">Покупка</span>
                                            :
                                                <>
                                                    {close < technicalIndicators.ema_10 && technicalIndicators.ema_10 < technicalIndicators.sma_10 ?
                                                        <span className="right-just red">Продажа</span>
                                                    :
                                                        <span className="right-just gray">Нейтральный</span>
                                                    }
                                                </>
                                        }
                                    </div>
                                    <div className="indicator-item">
                                        <span>EMA10</span>
                                        <span className="right-just">{technicalIndicators.ema_10?.toFixed(4) ?? 'N/A'}</span>
                                        {close === undefined || technicalIndicators.sma_10 === undefined || technicalIndicators.ema_10 === undefined ?
                                            <span className="right-just gray">N/A</span>
                                        :
                                            close > technicalIndicators.ema_10 && technicalIndicators.ema_10 > technicalIndicators.sma_10 ?
                                                <span className="right-just green">Покупка</span>
                                            :
                                                <>
                                                    {close < technicalIndicators.ema_10 && technicalIndicators.ema_10 < technicalIndicators.sma_10 ?
                                                        <span className="right-just red">Продажа</span>
                                                    :
                                                        <span className="right-just gray">Нейтральный</span>
                                                    }
                                                </>
                                        }
                                    </div>
                                    <div className="indicator-item">
                                        <span>MACD (12, 26)</span>
                                        <span className="right-just">{technicalIndicators.macd?.toFixed(4) ?? 'N/A'}</span>
                                        {technicalIndicators.macd === undefined || technicalIndicators.macd_signal === undefined ||
                                         technicalIndicatorsBefore.macd === undefined || technicalIndicatorsBefore.macd_signal === undefined ?
                                            <span className="right-just gray">N/A</span>
                                        :
                                            technicalIndicators.macd > technicalIndicators.macd_signal && technicalIndicatorsBefore.macd <= technicalIndicatorsBefore.macd_signal ?
                                                <span className="right-just green">Покупка</span>
                                            :
                                                <>
                                                    {technicalIndicators.macd < technicalIndicators.macd_signal && technicalIndicatorsBefore.macd >= technicalIndicatorsBefore.macd_signal ?
                                                        <span className="right-just red">Продажа</span>
                                                    :
                                                        <span className="right-just gray">Нейтральный</span>
                                                    }
                                                </>
                                        }
                                    </div>
                                    <div className="indicator-item">
                                        <span>MACD Signal</span>
                                        <span className="right-just">{technicalIndicators.macd_signal?.toFixed(4) ?? 'N/A'}</span>
                                        <span className="right-just grey">—</span>
                                    </div>
                                    <div className="indicator-item">
                                        <span>RSI (14)</span>
                                        <span className="right-just">{technicalIndicators.rsi?.toFixed(2) ?? 'N/A'}</span>
                                        {technicalIndicators.rsi === undefined ?
                                            <span className="right-just gray">N/A</span>
                                        :
                                            technicalIndicators.rsi < 30 ?
                                                <span className="right-just green">Покупка</span>
                                            :
                                                <>
                                                    {technicalIndicators.rsi > 70 ?
                                                        <span className="right-just red">Продажа</span>
                                                    :
                                                        <span className="right-just gray">Нейтральный</span>
                                                    }
                                                </>
                                        }
                                    </div>
                                    <div className="indicator-item">
                                        <span className="indicator-span">
                                            <span>ADX (14)</span>
                                            <span>
                                                <span className="gray">— +DI</span>
                                                <span className="gray">— -DI</span>
                                                <span className="gray">— ADX</span>
                                            </span>
                                        </span>
                                        <span className="right-just">
                                            <span></span>
                                            <span>
                                                <span>{technicalIndicators.plus_di?.toFixed(2) ?? 'N/A'}</span>
                                                <span>{technicalIndicators.minus_di?.toFixed(2) ?? 'N/A'}</span>
                                                <span>{technicalIndicators.adx?.toFixed(2) ?? 'N/A'}</span>
                                            </span>
                                        </span>
                                        {technicalIndicators.plus_di === undefined || technicalIndicators.minus_di === undefined || technicalIndicators.adx === undefined ?
                                            <span className="right-just gray">N/A</span>
                                        :
                                            technicalIndicators.plus_di > technicalIndicators.minus_di && technicalIndicators.adx > 25 ?
                                                <span className="right-just green">Покупка</span>
                                            :
                                                <>
                                                    {technicalIndicators.minus_di > technicalIndicators.plus_di && technicalIndicators.adx > 25 ?
                                                        <span className="right-just red">Продажа</span>
                                                    :
                                                        <span className="right-just gray">Нейтральный</span>
                                                    }
                                                </>
                                        }
                                    </div>
                                    <div className="indicator-item">
                                        <span>ATR (14)</span>
                                        <span className="right-just">{technicalIndicators.atr?.toFixed(4) ?? 'N/A'}</span>
                                        <span className="right-just grey">—</span>
                                    </div>
                                    <div className="indicator-item">
                                        <span className="indicator-span">
                                            <span>Bollinger Bands (20)</span>
                                            <span>
                                                <span className="gray">— Top Line</span>
                                                <span className="gray">— Middle Line</span>
                                                <span className="gray">— Bottom Line</span>
                                            </span>
                                        </span>
                                        <span className="right-just">
                                            <span></span>
                                            <span>
                                                <span>{technicalIndicators.bb_upper?.toFixed(4) ?? 'N/A'}</span>
                                                <span>{technicalIndicators.bb_middle?.toFixed(4) ?? 'N/A'}</span>
                                                <span>{technicalIndicators.bb_lower?.toFixed(4) ?? 'N/A'}</span>
                                            </span>
                                        </span>
                                        {close === undefined || technicalIndicators.bb_upper === undefined || technicalIndicators.bb_lower === undefined ?
                                            <span className="signal right-just gray">N/A</span>
                                        :
                                            close <= technicalIndicators.bb_lower ?
                                                <span className="signal right-just green">Покупка</span>
                                            :
                                                <>
                                                    {close >= technicalIndicators.bb_upper ?
                                                        <span className="signal right-just red">Продажа</span>
                                                    :
                                                        <span className="signal right-just gray">Нейтральный</span>
                                                    }
                                                </>
                                        }
                                    </div>
                                    <div className="indicator-item">
                                        <span className="indicator-span">
                                            <span>Stochastic (14)</span>
                                            <span>
                                                <span className="gray">— %K</span>
                                                <span className="gray">— %D</span>
                                            </span>
                                        </span>
                                        <span className="right-just">
                                            <span></span>
                                            <span>
                                                <span>{technicalIndicators.stochastic_k?.toFixed(4) ?? 'N/A'}</span>
                                                <span>{technicalIndicators.stochastic_d?.toFixed(4) ?? 'N/A'}</span>
                                            </span>
                                        </span>
                                        {technicalIndicators.stochastic_k === undefined || technicalIndicators.stochastic_d === undefined ||
                                         technicalIndicatorsBefore.stochastic_k === undefined || technicalIndicatorsBefore.stochastic_d === undefined ?
                                            <span className="signal right-just gray">N/A</span>
                                        :
                                            technicalIndicators.stochastic_k < 20 &&
                                            technicalIndicators.stochastic_k > technicalIndicators.stochastic_d &&
                                            technicalIndicatorsBefore.stochastic_k <= technicalIndicatorsBefore.stochastic_d ?
                                                <span className="signal right-just green">Покупка</span>
                                            :
                                                <>
                                                    {technicalIndicators.stochastic_k > 80 &&
                                                    technicalIndicators.stochastic_k < technicalIndicators.stochastic_d &&
                                                    technicalIndicatorsBefore.stochastic_k >= technicalIndicatorsBefore.stochastic_d ?
                                                        <span className="signal right-just red">Продажа</span>
                                                    :
                                                        <span className="signal right-just gray">Нейтральный</span>
                                                    }
                                                </>
                                        }
                                    </div>
                                </div>
                            </>
                        }
                    </div>
                    <div className="chart">
                        <h1>График {currency_pair}</h1>
                        <div ref={chartRef} style={{ height: '650px', width: '100%', display: 'grid', justifySelf: 'start'}} />
                    </div>
                </div>
                {predictions.length === undefined ? null :
                    <>
                        <div className="predictions">
                            <h1>Прогнозы <span>{firstTitle}</span><span>/</span><span>{secondTitle}</span> ({currency_pair}) - на 7 дней</h1>
                            {userSubscription? (
                                <>
                                    {userSubscription?.results[0]?.status == 'active' ? (
                                        <>
                                            <div className="predictions-items">
                                                <div className="item-title">
                                                    <span className="just-left">День недели</span>
                                                    <span>Начало дня</span>
                                                    <span>Направление</span>
                                                    <span className="just-end">Конец дня</span>
                                                </div>
                                                <div className="item">
                                                    <span className="just-left">{new Date(predictions[1].date).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', weekday: 'long' })}</span>
                                                    <span className="just-center">{close === undefined ? null : close.toFixed(4)}</span>
                                                    {close < predictions[1].value ?
                                                        <span className="green just-center"><IoTriangleSharp /> Повысится</span>
                                                        :
                                                        <span className="red just-center"><IoTriangleSharp /> Понизится</span>
                                                    }
                                                    <span>
                                        {predictions[1].value}
                                                        {((predictions[1].value - close) / close * 100) > 0 ?
                                                            <span className="green-none-style">+{((predictions[1].value - close) / close * 100).toFixed(2)}%</span>
                                                            :
                                                            <span className="red-none-style">{((predictions[1].value - close) / close * 100).toFixed(2)}%</span>
                                                        }
                                    </span>
                                                </div>
                                                <div className="item">
                                                    <span className="just-left">{new Date(predictions[2].date).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', weekday: 'long' })}</span>
                                                    <span className="just-center">{predictions[1].value}</span>
                                                    {predictions[1].value < predictions[2].value ?
                                                        <span className="green just-center"><IoTriangleSharp /> Повысится</span>
                                                        :
                                                        <span className="red just-center"><IoTriangleSharp /> Понизится</span>
                                                    }
                                                    <span>
                                        {predictions[2].value}
                                                        {((predictions[2].value - predictions[1].value) / predictions[1].value * 100) > 0 ?
                                                            <span className="green-none-style">+{((predictions[2].value - predictions[1].value) / predictions[1].value * 100).toFixed(2)}%</span>
                                                            :
                                                            <span className="red-none-style">{((predictions[2].value - predictions[1].value) / predictions[1].value * 100).toFixed(2)}%</span>
                                                        }
                                    </span>
                                                </div>
                                                <div className="item">
                                                    <span className="just-left">{new Date(predictions[3].date).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', weekday: 'long' })}</span>
                                                    <span className="just-center">{predictions[2].value}</span>
                                                    {predictions[2].value < predictions[3].value ?
                                                        <span className="green just-center"><IoTriangleSharp /> Повысится</span>
                                                        :
                                                        <span className="red just-center"><IoTriangleSharp /> Понизится</span>
                                                    }
                                                    <span>
                                        {predictions[3].value}
                                                        {((predictions[3].value - predictions[2].value) / predictions[2].value * 100) > 0 ?
                                                            <span className="green-none-style">+{((predictions[3].value - predictions[2].value) / predictions[2].value * 100).toFixed(2)}%</span>
                                                            :
                                                            <span className="red-none-style">{((predictions[3].value - predictions[2].value) / predictions[2].value * 100).toFixed(2)}%</span>
                                                        }
                                    </span>
                                                </div>
                                                <div className="item">
                                                    <span className="just-left">{new Date(predictions[4].date).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', weekday: 'long' })}</span>
                                                    <span className="just-center">{predictions[3].value}</span>
                                                    {predictions[3].value < predictions[4].value ?
                                                        <span className="green just-center"><IoTriangleSharp /> Повысится</span>
                                                        :
                                                        <span className="red just-center"><IoTriangleSharp /> Понизится</span>
                                                    }
                                                    <span>
                                        {predictions[4].value}
                                                        {((predictions[4].value - predictions[3].value) / predictions[3].value * 100) > 0 ?
                                                            <span className="green-none-style">+{((predictions[4].value - predictions[3].value) / predictions[3].value * 100).toFixed(2)}%</span>
                                                            :
                                                            <span className="red-none-style">{((predictions[4].value - predictions[3].value) / predictions[3].value * 100).toFixed(2)}%</span>
                                                        }
                                    </span>
                                                </div>
                                                <div className="item">
                                                    <span className="just-left">{new Date(predictions[5].date).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', weekday: 'long' })}</span>
                                                    <span className="just-center">{predictions[4].value}</span>
                                                    {predictions[4].value < predictions[5].value ?
                                                        <span className="green just-center"><IoTriangleSharp /> Повысится</span>
                                                        :
                                                        <span className="red just-center"><IoTriangleSharp /> Понизится</span>
                                                    }
                                                    <span>
                                        {predictions[5].value}
                                                        {((predictions[5].value - predictions[4].value) / predictions[4].value * 100) > 0 ?
                                                            <span className="green-none-style">+{((predictions[5].value - predictions[4].value) / predictions[4].value * 100).toFixed(2)}%</span>
                                                            :
                                                            <span className="red-none-style">{((predictions[5].value - predictions[4].value) / predictions[4].value * 100).toFixed(2)}%</span>
                                                        }
                                    </span>
                                                </div>
                                                <div className="item">
                                                    <span className="just-left">{new Date(predictions[6].date).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', weekday: 'long' })}</span>
                                                    <span className="just-center">{predictions[5].value}</span>
                                                    {predictions[5].value < predictions[6].value ?
                                                        <span className="green just-center"><IoTriangleSharp /> Повысится</span>
                                                        :
                                                        <span className="red just-center"><IoTriangleSharp /> Понизится</span>
                                                    }
                                                    <span>
                                        {predictions[6].value}
                                                        {((predictions[6].value - predictions[5].value) / predictions[5].value * 100) > 0 ?
                                                            <span className="green-none-style">+{((predictions[6].value - predictions[5].value) / predictions[5].value * 100).toFixed(2)}%</span>
                                                            :
                                                            <span className="red-none-style">{((predictions[6].value - predictions[5].value) / predictions[5].value * 100).toFixed(2)}%</span>
                                                        }
                                    </span>
                                                </div>
                                                <div className="item">
                                                    <span className="just-left">{new Date(predictions[7].date).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', weekday: 'long' })}</span>
                                                    <span className="just-center">{predictions[6].value}</span>
                                                    {predictions[6].value < predictions[7].value ?
                                                        <span className="green just-center"><IoTriangleSharp /> Повысится</span>
                                                        :
                                                        <span className="red just-center"><IoTriangleSharp /> Понизится</span>
                                                    }
                                                    <span>
                                        {predictions[7].value}
                                                        {((predictions[7].value - predictions[6].value) / predictions[6].value * 100) > 0 ?
                                                            <span className="green-none-style">+{((predictions[7].value - predictions[6].value) / predictions[6].value * 100).toFixed(2)}%</span>
                                                            :
                                                            <span className="red-none-style">{((predictions[7].value - predictions[6].value) / predictions[6].value * 100).toFixed(2)}%</span>
                                                        }
                                    </span>
                                                </div>
                                            </div>
                                        </>
                                    )
                                    :
                                        <div className="predictions-items sub-banner">
                                            <span className="errorr">Прогнозы доступны только подписчикам FXPredict Premium</span>
                                            <Link to="/subscriptions">Оформить подписку</Link>
                                        </div>
                                    }
                                </>
                            )
                            :
                                <div className="predictions-items sub-banner">
                                    <span className="errorr">Прогнозы доступны только подписчикам FXPredict Premium</span>
                                    <Link to="/subscriptions">Оформить подписку</Link>
                                </div>
                            }
                        </div>
                    </>
                }
            </div>
        </div>
    );
};

export default CurrencyChart;