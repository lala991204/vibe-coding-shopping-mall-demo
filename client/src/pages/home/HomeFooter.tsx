import { memo } from 'react'
import { BrandLogo } from '@/components/BrandLogo'
import {
  FOOTER_BUSINESS,
  FOOTER_CS,
  FOOTER_SERVICE_LINKS,
} from './footerContent'

function IconInstagram() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden>
      <rect x="3" y="3" width="18" height="18" rx="5" stroke="currentColor" strokeWidth="1.4" />
      <circle cx="12" cy="12" r="4" stroke="currentColor" strokeWidth="1.4" />
      <circle cx="17.2" cy="6.8" r="1" fill="currentColor" />
    </svg>
  )
}

function IconBlog() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path
        d="M6 4h9l5 5v11a1 1 0 01-1 1H6a1 1 0 01-1-1V5a1 1 0 011-1z"
        stroke="currentColor"
        strokeWidth="1.4"
      />
      <path d="M15 4v5h5M8 12h8M8 16h6" stroke="currentColor" strokeWidth="1.4" />
    </svg>
  )
}

function IconFacebook() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path
        d="M14 8h3V5h-3c-2.2 0-4 1.8-4 4v2H7v3h3v8h3v-8h2.5l.5-3H13V9c0-.6.4-1 1-1z"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
    </svg>
  )
}

function HomeFooterComponent() {
  const b = FOOTER_BUSINESS

  return (
    <footer className="home-footer" id="brand">
      <div className="home-footer__inner">
        <section className="home-footer__col home-footer__col--company" aria-labelledby="footer-company">
          <h2 id="footer-company" className="home-footer__trade-name">
            {b.tradeName}
          </h2>
          <dl className="home-footer__info">
            <div>
              <dt>상호</dt>
              <dd>{b.tradeName}</dd>
            </div>
            <div>
              <dt>대표</dt>
              <dd>{b.representative}</dd>
            </div>
            <div>
              <dt>대표전화</dt>
              <dd>
                <a href={`tel:${b.phone.replace(/-/g, '')}`}>{b.phone}</a>
              </dd>
            </div>
            <div>
              <dt>팩스</dt>
              <dd>{b.fax}</dd>
            </div>
            <div>
              <dt>주소</dt>
              <dd>{b.address}</dd>
            </div>
            <div>
              <dt>사업자등록번호</dt>
              <dd>
                {b.businessNumber}{' '}
                <a href="#business-info" className="home-footer__inline-link">
                  [사업자정보확인]
                </a>
              </dd>
            </div>
            <div>
              <dt>통신판매업 신고번호</dt>
              <dd>{b.mailOrderNumber}</dd>
            </div>
            <div>
              <dt>개인정보 보호책임자</dt>
              <dd>{b.privacyOfficer}</dd>
            </div>
            <div>
              <dt>E-mail</dt>
              <dd>
                <a href={`mailto:${b.email}`}>{b.email}</a>
              </dd>
            </div>
          </dl>
        </section>

        <section className="home-footer__col home-footer__col--cs" aria-labelledby="footer-cs">
          <h3 id="footer-cs" className="home-footer__heading">
            고객센터
          </h3>
          <p className="home-footer__phone">
            <a href={`tel:${b.phone.replace(/-/g, '')}`}>{b.phone}</a>
          </p>
          <p className="home-footer__hours">
            {FOOTER_CS.hoursWeekday}
            <br />
            {FOOTER_CS.hoursWeekend}
          </p>
          <button type="button" className="home-footer__account-btn">
            + 입금계좌 정보
          </button>
          <div className="home-footer__social" aria-label="소셜 미디어">
            <a href="#social" aria-label="Instagram">
              <IconInstagram />
            </a>
            <a href="#social" aria-label="Blog">
              <IconBlog />
            </a>
            <a href="#social" aria-label="Facebook">
              <IconFacebook />
            </a>
          </div>
        </section>

        <section
          className="home-footer__col home-footer__col--service"
          aria-labelledby="footer-service"
        >
          <h3 id="footer-service" className="home-footer__heading">
            서비스 정보
          </h3>
          <ul className="home-footer__links">
            {FOOTER_SERVICE_LINKS.map((link) => (
              <li key={link.href}>
                <a
                  href={link.href}
                  className={link.emphasis ? 'home-footer__link--emphasis' : undefined}
                >
                  {link.label}
                </a>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <div className="home-footer__bottom">
        <p className="home-footer__copy">
          Copyright © {b.tradeName} All rights reserved.{' '}
          <BrandLogo variant="inline" showTagline={false} />
        </p>
      </div>
    </footer>
  )
}

export const HomeFooter = memo(HomeFooterComponent)
