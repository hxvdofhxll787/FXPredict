import React from "react";
import { LuLoaderCircle } from "react-icons/lu";
import { Line } from "react-chartjs-2";
import {
    Chart as ChartJS,
    CategoryScale,
    LinearScale,
    PointElement,
    LineElement,
    Title,
    Tooltip,
    Legend,
} from "chart.js";

// Регистрация компонентов Chart.js
ChartJS.register(
    CategoryScale,
    LinearScale,
    PointElement,
    LineElement,
    Title,
    Tooltip,
    Legend
);

// Плагин для вертикальной линии, следующей за курсором
const cursorLinePlugin = {
    id: "cursorLine",
    afterDraw(chart) {
        const { ctx, tooltip, scales } = chart;
        if (tooltip._active && tooltip._active.length) {
            const activePoint = tooltip._active[0];
            const x = activePoint.element.x; // Координата X ближайшей точки
            const topY = scales.y.top; // Верхняя граница области данных
            const bottomY = scales.y.bottom; // Нижняя граница области данных

            // Рисуем вертикальную линию
            ctx.save();
            ctx.beginPath();
            ctx.moveTo(x, topY);
            ctx.lineTo(x, bottomY);
            ctx.lineWidth = 1;
            ctx.strokeStyle = "#089981";
            ctx.stroke();
            ctx.restore();
        }
    },
};

function EconomyChart({ data, filterRange }) {
    // Подготовка данных для Chart.js
    const chartData = {
        labels: data
            .map((item) => {
                const date = new Date(item.date);
                if (isNaN(date.getTime())) return "Неверная дата";
                if (filterRange === "1year") {
                    // Для фильтра "1 год" возвращаем месяц и год (например, "Июн 2024")
                    return date.toLocaleDateString("ru-RU", { month: "short", year: "numeric" });
                }
                // Для других фильтров возвращаем только год
                return date.getFullYear().toString();
            })
            .reverse(), // Реверс для отображения от старого к новому
        datasets: [
            {
                label: "", // Пустая метка
                data: data.map((item) => item.value).reverse(),
                borderColor: "#089981",
                backgroundColor: "#089981",
                fill: false,
                tension: 0.1,
                pointRadius: 4,
                pointHoverRadius: 6,
            },
        ],
    };

    // Отслеживание уникальных годов
    const uniqueYears = [...new Set(
        data
            .map((item) => {
                const date = new Date(item.date);
                return isNaN(date.getTime()) ? null : date.getFullYear().toString();
            })
            .filter((year) => year !== null)
    )];

    // Параметры диаграммы
    const chartOptions = {
        responsive: true,
        maintainAspectRatio: false, // Отключить фиксированное соотношение сторон
        interaction: {
            mode: "nearest", // Выбирать ближайшую точку
            intersect: false, // Подсказка при наведении на любую часть графика
            axis: "x", // Определять ближайшую точку по оси X
        },
        plugins: {
            legend: {
                display: false, // Скрыть легенду
            },
            tooltip: {
                displayColors: false, // Убрать цветной квадрат
                callbacks: {
                    title: () => "", // Убрать заголовок подсказки
                    label: function (context) {
                        const index = context.dataIndex;
                        const originalIndex = data.length - 1 - index; // Корректировка для перевернутых данных
                        const date = new Date(data[originalIndex].date);
                        const formattedDate = isNaN(date.getTime())
                            ? "Неверная дата"
                            : date.toLocaleDateString("ru-RU");
                        return `${formattedDate}: ${context.parsed.y}%`;
                    },
                },
            },
        },
        scales: {
            x: {
                title: {
                    display: false, // Удалить "Дата"
                },
                grid: {
                    display: false, // Удалить линии сетки по оси x
                },
                border: {
                    display: false, // Удалить линию по оси x
                },
                ticks: {
                    maxRotation: 0, // Запретить максимальный поворот
                    minRotation: 0, // Запретить минимальный поворот
                    autoSkip: false, // Отключить автоматический пропуск меток
                    maxTicksLimit: filterRange === "1year" ? 10 : 10, // Уменьшено для "1 год" из-за большего шрифта
                    color: "#131313", // Цвет значений на оси X
                    font: {
                        size: filterRange === "1year" ? 12 : 12, // Увеличен шрифт для "1 год"
                    },
                    callback: function (value, index, values) {
                        const label = chartData.labels[index];
                        if (label === "Неверная дата") return "";

                        if (filterRange === "1year") {
                            // Для "1 год": показывать месяц или год
                            const date = new Date(data[data.length - 1 - index].date);
                            const year = date.getFullYear().toString();
                            const month = date.toLocaleDateString("ru-RU", { month: "short" });
                            // Показывать год только для первой точки в году
                            if (chartData.labels.indexOf(`${month} ${year}`) === index) {
                                return year;
                            }
                            return month;
                        } else {
                            // Для "5 лет" и "За всё время": показывать только уникальные годы
                            return label !== "Неверная дата" && chartData.labels.indexOf(label) === index ? label : "";
                        }
                    },
                },
            },
            y: {
                title: {
                    display: false, // Удалить "Значение (%)"
                },
                grid: {
                    display: false, // Удалить линии сетки по оси y
                },
                border: {
                    display: false, // Удалить линию по оси y
                },
                position: "right", // Ось y справа
                beginAtZero: false,
                ticks: {
                    color: "#131313", // Цвет значений на оси Y
                },
            },
        },
    };

    return (
        <div className="economy-chart">
            {data.length > 0 ? (
                <Line
                    data={chartData}
                    options={chartOptions}
                    height={300}
                    plugins={[cursorLinePlugin]} // Регистрация плагина
                />
            ) : (
                <>
                    <p><LuLoaderCircle /></p>
                </>
            )}
        </div>
    );
}

export default EconomyChart;