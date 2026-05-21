import { type FormEvent, memo, useState } from 'react'

function HomeNewsletterComponent() {
  const [email, setEmail] = useState('')

  function handleSubmit(e: FormEvent) {
    e.preventDefault()
    if (!email.trim()) return
    setEmail('')
    alert('뉴스레터 구독이 등록되었습니다.')
  }

  return (
    <section className="home-newsletter">
      <h2 className="home-newsletter__title">LIGHTING LETTER</h2>
      <p className="home-newsletter__text">
        신제품 조명, 인테리어 팁, 쇼룸 소식을 가장 먼저 받아보세요.
      </p>
      <form className="home-newsletter__form" onSubmit={handleSubmit}>
        <input
          type="email"
          placeholder="Email address"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          aria-label="이메일"
        />
        <button type="submit">SIGN UP</button>
      </form>
    </section>
  )
}

export const HomeNewsletter = memo(HomeNewsletterComponent)
