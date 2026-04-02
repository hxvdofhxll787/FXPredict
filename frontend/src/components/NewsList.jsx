import React, {use, useEffect, useState} from 'react';
import axios from 'axios';
import {Link, useParams} from "react-router-dom";
import './NewsList.css';

const NewsList = () => {
    const { param } = useParams()
    const [news, setNews] = useState([]);
    const [totalPages, setTotalPages] = useState(0)
    const [page, setPage] =useState(1)
    const [error, setError] = useState(null);

    let param_filtered = ''

    if (param === "all") param_filtered = ""
    if (param === "tass") param_filtered = "ТАСС"
    if (param === "rbc-crypto") param_filtered = "РБК Крипто"
    if (param === "rbc-investments") param_filtered = "РБК Инвестиции"
    if (param === "lenta") param_filtered = "Lenta"

    useEffect(() => {
        const fetchNews = async () => {
            try {
                const response = await axios.get(`http://localhost:8000/api/news/?source=${param_filtered}&page=${page}`);
                setNews(response.data.results || response.data);
                setTotalPages(Math.ceil(response.data.count / 30))
            } catch (err) {
                setError('Ошибка при загрузке новостей');
            }
        };

        fetchNews();
    }, [page, param]);

    if (error) return <div>{error}</div>;

    return (
        <div className="content">
            <div className="news-container">
                <div className="breadcrumbs">
                    <Link to="/">Главная</Link>
                    <span>/</span>
                    <span>Новости</span>
                </div>
                <h1>Новости</h1>
                <div className="filters">
                    <Link to="/news/all" onClick={() => setPage(1)} className={param === "all" ? 'news-active' : 'news-inactive'}>Все новости</Link>
                    <Link to="/news/rbc-investments" onClick={() => setPage(1)} className={param === "rbc-investments" ? 'news-active' : 'news-inactive'}>РБК Инвестиции</Link>
                    <Link to="/news/rbc-crypto" onClick={() => setPage(1)} className={param === "rbc-crypto" ? 'news-active' : 'news-inactive'}>РБК Крипто</Link>
                    <Link to="/news/tass" onClick={() => setPage(1)} className={param === "tass" ? 'news-active' : 'news-inactive'}>ТАСС</Link>
                    <Link to="/news/lenta" onClick={() => setPage(1)} className={param === "lenta" ? 'news-active' : 'news-inactive'}>Lenta</Link>
                </div>
                <div className="news-list">
                    {news.map((item) => (
                        <Link key={item.id} to={`/news/article/${item.id}`}>
                            <div className="news-item">
                            <div>
                                <span>{item.source}</span>
                                <span>-</span>
                                <span>{new Date(item.published_at).toLocaleString('ru-RU', {
                                    day: 'numeric',
                                    month: 'short',
                                    hour: '2-digit',
                                    minute: '2-digit'
                                })}</span>
                            </div>
                            <span className="news-item-title">{item.title}</span>
                            {/*<div dangerouslySetInnerHTML={{ __html: item.content }}></div>*/}
                            {/*{item.image_url && <img src={item.image_url} alt={item.title} />}*/}
                            {/*<a href={item.url} target="_blank" rel="noopener noreferrer">Читать оригинал</a>*/}
                            </div>
                        </Link>
                    ))}
                </div>
                <div className="news_pagination">
                    <Link to="#" className={page === 1 ? "pagination-inactive" : "pagination-active"} onClick={() => setPage(1)}>&laquo;</Link>
                    <Link to="#" className={page === 1 ? "pagination-inactive" : "pagination-active"} onClick={() => setPage(page - 1)}>&#8249;</Link>
                    <span>{page} из {totalPages}</span>
                    <Link to="#" className={page === totalPages ? "pagination-inactive" : "pagination-active"} onClick={() => setPage(page + 1)}>&#8250;</Link>
                    <Link to="#" className={page === totalPages ? "pagination-inactive" : "pagination-active"} onClick={() => setPage(totalPages)}>&raquo;</Link>
                </div>
            </div>
        </div>
    );
};

export default NewsList;