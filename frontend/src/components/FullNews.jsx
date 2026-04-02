import React, {useEffect, useState} from 'react';
import axios from 'axios';
import {Link, useParams} from "react-router-dom";
import { FaExternalLinkSquareAlt } from "react-icons/fa";
import './FullNews.css';

const FullNews = () => {
    const { id } = useParams()
    const [news, setNews] = useState({});
    const [error, setError] = useState(null);

    useEffect(() => {
        const fetchNews = async () => {
            try {
                const response = await axios.get(`http://localhost:8000/api/news/?id=${id}`);
                setNews(response.data.results[0]);
            } catch (err) {
                setError('Ошибка при загрузке новости');
            }
        };

        fetchNews();
    }, [id]);

    const currentFilter = {
            "ТАСС": "tass",
            "РБК Крипто": "rbc-crypto",
            "РБК Инвестиции": "rbc-investments",
            "Lenta": "lenta"
        }[news.source] || "";

    if (error) return <div>{error}</div>;

    return (
        <div className="content">
            <div className="full-news">
                <div className="breadcrumbs">
                    <Link to="/">Главная</Link>
                    <span>/</span>
                    <Link to="/news/all">Новости</Link>
                    <span>/</span>
                    <Link to={`/news/${currentFilter}`}>{news.source}</Link>
                    <span>/</span>
                    <span className="truncate-text">{news.title}</span>
                </div>
                <h1>{news.title}</h1>
                <div className="source-date">
                    <span>{news.source}</span>
                    <span>-</span>
                    <span>{new Date(news.published_at).toLocaleString('ru-RU', {
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit'
                    })}</span>
                </div>
                {news.image_url && <img src={news.image_url} alt={news.title} />}
                <div dangerouslySetInnerHTML={{ __html: news.content }} className="content-news"></div>
                <a href={news.url} target="_blank" rel="noopener noreferrer" className="read-original">Читать оригинал на {news.source} <FaExternalLinkSquareAlt /></a>
            </div>
        </div>
    );
};

export default FullNews;