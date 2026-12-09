import Link from 'next/link';

export default function HomePage() {
  return (
    <>
      <section className="hero">
        <div className="container hero-grid">
          <div>
            <div className="eyebrow">Субтитры для видео</div>
            <h1>Соберите субтитры к ролику и экспортируйте SRT за один сеанс</h1>
            <p className="lead">
              Загрузите видео или вставьте ссылку на YouTube, расставьте таймкоды вручную или сгенерируйте черновик автоматически, а затем выберите стиль показа — от простых титров до караоке.
            </p>
            <div className="hero-actions">
              <Link className="btn btn-primary" href="/register">Начать бесплатно</Link>
              <Link className="btn btn-secondary" href="/login">Войти в аккаунт</Link>
            </div>
            <p className="meta">Бесплатный план: 5 проектов и 30 минут распознавания в месяц.</p>
          </div>
          <div className="preview-panel" aria-label="Пример отображения субтитров">
            <div className="preview-placeholder" />
            <div className="preview-caption">
              Субтитры могут <span className="hl">подсвечивать</span> слова в момент произнесения
            </div>
          </div>
        </div>
      </section>

      <section className="section section-border" id="features">
        <div className="container">
          <div className="section-head">
            <h2>Что можно настроить</h2>
            <p>Редактор хранит таймкоды и стиль отдельно, поэтому один проект можно экспортировать в разные форматы без пересборки.</p>
          </div>
          <div className="feature-list">
            <div className="feature-item">
              <div className="feature-kicker">Стиль показа</div>
              <h3>4 режима отображения</h3>
              <p>Простые титры, подсветка активной фразы, караоке по словам и плавающий блок поверх видео.</p>
            </div>
            <div className="feature-item">
              <div className="feature-kicker">Источник</div>
              <h3>Файл или ссылка</h3>
              <p>Загрузите MP4/WebM/MOV или вставьте прямую ссылку на видеофайл. Импорт YouTube/Vimeo — скоро.</p>
            </div>
            <div className="feature-item">
              <div className="feature-kicker">Таймкоды</div>
              <h3>Ручная правка по миллисекундам</h3>
              <p>Каждая реплика хранит начало, конец и текст. Можно править список и сразу видеть результат в плеере.</p>
            </div>
            <div className="feature-item">
              <div className="feature-kicker">Автогенерация</div>
              <h3>Черновик из аудио</h3>
              <p>При подключённом ключе распознавания сервис создаёт черновик субтитров, который вы дополняете вручную.</p>
            </div>
            <div className="feature-item">
              <div className="feature-kicker">Экспорт</div>
              <h3>SRT и VTT</h3>
              <p>Выгружайте стандартные файлы для YouTube, плееров и монтажных программ без ручной конвертации.</p>
            </div>
            <div className="feature-item">
              <div className="feature-kicker">Проекты</div>
              <h3>Сохранение в аккаунте</h3>
              <p>Проекты, стиль и таймкоды сохраняются в базе, чтобы вернуться к монтажу позже с любого устройства.</p>
            </div>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="section-head">
            <h2>Как это работает</h2>
          </div>
          <div className="steps">
            <div>
              <div className="step-num">01</div>
              <h3>Добавьте видео</h3>
              <p>Загрузите файл или укажите ссылку. Проект сохранится в вашем аккаунте.</p>
            </div>
            <div>
              <div className="step-num">02</div>
              <h3>Создайте текст</h3>
              <p>Введите реплики вручную или запустите автогенерацию, затем поправьте таймкоды.</p>
            </div>
            <div>
              <div className="step-num">03</div>
              <h3>Экспортируйте</h3>
              <p>Выберите стиль показа, проверьте превью и скачайте файл SRT или VTT.</p>
            </div>
          </div>
        </div>
      </section>

      <section className="section section-border" id="pricing">
        <div className="container">
          <div className="section-head">
            <h2>Тарифы</h2>
            <p>Лимиты считаются по календарному месяцу. Оплата и итоговая цена пересчитываются на сервере перед подтверждением платежа.</p>
          </div>
          <div className="plans">
            <div className="plan">
              <div className="plan-name">Free</div>
              <div className="plan-price">0 ₽ <span>/ месяц</span></div>
              <p className="plan-desc">Для пробных роликов и ручной сборки субтитров.</p>
              <ul>
                <li>5 проектов в месяц</li>
                <li>30 минут автогенерации</li>
                <li>Экспорт SRT и VTT</li>
                <li>Сохранение проектов</li>
              </ul>
              <Link className="btn btn-secondary" href="/register">Начать бесплатно</Link>
            </div>
            <div className="plan featured">
              <div className="plan-name">Pro</div>
              <div className="plan-price">990 ₽ <span>/ месяц</span></div>
              <p className="plan-desc">Для регулярных выпусков и коротких вертикальных видео.</p>
              <ul>
                <li>50 проектов в месяц</li>
                <li>300 минут автогенерации</li>
                <li>Все стили отображения</li>
                <li>Приоритетная обработка</li>
              </ul>
              <Link className="btn btn-primary" href="/register">Выбрать Pro</Link>
            </div>
            <div className="plan">
              <div className="plan-name">Business</div>
              <div className="plan-price">3 900 ₽ <span>/ месяц</span></div>
              <p className="plan-desc">Для команды, которая выпускает много видео.</p>
              <ul>
                <li>Безлимит проектов</li>
                <li>1 200 минут автогенерации</li>
                <li>Общие лимиты команды (в разработке)</li>
                <li>Счёт и закрывающие документы по запросу</li>
              </ul>
              <Link className="btn btn-secondary" href="/register">Связаться и начать</Link>
            </div>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="section-head">
            <h2>Вопросы</h2>
          </div>
          <div className="faq">
            <div className="faq-item">
              <h3>Можно использовать свой текст?</h3>
              <p>Да. Вы можете не запускать автогенерацию, а вставить или набрать реплики и расставить таймкоды вручную.</p>
            </div>
            <div className="faq-item">
              <h3>Какие форматы видео поддерживаются?</h3>
              <p>Для загрузки — MP4, WebM и MOV. Также можно указать прямую ссылку на видеофайл. Импорт по ссылке YouTube/Vimeo планируется позже.</p>
            </div>
            <div className="faq-item">
              <h3>Где хранятся данные?</h3>
              <p>Аккаунт и проекты хранятся в базе данных Neon Postgres в регионе проекта. Пароли сохраняются только в виде хэша.</p>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
