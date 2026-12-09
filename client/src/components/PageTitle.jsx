import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'

// Browser tab titles, so a student with several tabs open can tell them apart.
const TITLES = [
  [/^\/$/, 'Home'], [/^\/login/, 'Sign in'], [/^\/register/, 'Create account'],
  [/^\/practice\/system_design\/cases/, 'System design case studies'], [/^\/practice\/aptitude/, 'Aptitude'], [/^\/practice\/dsa/, 'DSA'],
  [/^\/practice\/cs_fundamentals/, 'CS Fundamentals'], [/^\/practice\/code_reading/, 'Code Reading'], [/^\/practice\/system_design/, 'System Design'],
  [/^\/practice\/business/, 'Business Skills'], [/^\/mock\/attempt/, 'Mock test in progress'], [/^\/mock\/report/, 'Mock test report'], [/^\/mock/, 'Mock tests'],
  [/^\/interview\/report/, 'Interview report'], [/^\/interview\/./, 'Interview in progress'], [/^\/interview/, 'Mock interviews'],
  [/^\/communication/, 'Communication'], [/^\/companies/, 'Company patterns'], [/^\/resume/, 'Resume check'], [/^\/profile/, 'Your profile'],
  [/^\/placement/, 'Placement cell'], [/^\/admin\/people/, 'People and roles'], [/^\/contribute/, 'Contribute'], [/^\/review/, 'Review queue'],
]

export default function PageTitle() {
  const { pathname } = useLocation()
  useEffect(() => {
    const hit = TITLES.find(([re]) => re.test(pathname))
    document.title = hit ? `${hit[1]} · All In One Prep` : 'All In One Prep'
  }, [pathname])
  return null
}
