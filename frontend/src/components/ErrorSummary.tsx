import Alert from '@mui/material/Alert'
import AlertTitle from '@mui/material/AlertTitle'
import Box from '@mui/material/Box'
import Link from '@mui/material/Link'
import { useEffect, useRef } from 'react'
import { goToField, type Problem } from './problems'

type Props = {
  problems: Problem[]
  // Her hatalı kaydetme denemesinde artar; özet o zaman görünür yere kaydırılır (useErrorSummary().attempt).
  attempt: number
  title?: string
}

// Ekranın üstündeki hata özeti (0.5). Sorun yoksa hiçbir şey göstermez.
export default function ErrorSummary({ problems, attempt, title = 'Kaydedilmedi. Şunları düzeltin:' }: Props) {
  const ref = useRef<HTMLDivElement>(null)
  const shown = problems.length > 0

  // Odak da özete geçer: ekran okuyucu özeti okur. Ayrıca odak basılan düğmede kalırsa, düğme çift tıklama
  // korumasından sonra yeniden açılınca React odağı ona geri verir ve tarayıcı sayfayı düğmeye geri kaydırırdı.
  useEffect(() => {
    if (attempt === 0 || !ref.current) return
    ref.current.focus({ preventScroll: true })
    ref.current.scrollIntoView?.({ behavior: 'smooth', block: 'center' })
  }, [attempt])

  if (!shown) return null
  return (
    <Alert ref={ref} severity="error" tabIndex={-1} sx={{ mb: 2, '&:focus': { outline: 'none' } }}>
      <AlertTitle>{title}</AlertTitle>
      <Box component="ul" sx={{ m: 0, pl: 2.5 }}>
        {problems.map((p, i) => (
          <li key={`${p.field ?? ''}-${i}`}>
            {p.field ? (
              <Link component="button" type="button" color="inherit" sx={{ textAlign: 'left', verticalAlign: 'baseline' }}
                onClick={() => {
                  if (p.reveal) {
                    p.reveal()
                    setTimeout(() => goToField(p.field!), 0)
                  } else {
                    goToField(p.field!)
                  }
                }}>
                {p.text}
              </Link>
            ) : (
              p.text
            )}
          </li>
        ))}
      </Box>
    </Alert>
  )
}
