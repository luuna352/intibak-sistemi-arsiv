// Sayfayı uygulamadaki gibi bir "data router" içinde çizer (main.tsx createBrowserRouter kullanır). Kaydedilmemiş
// değişiklik uyarısı (useBlocker) sadece böyle bir router içinde çalışır. extra: aynı router'da başka sayfalar
// (ör. menüden gidilen sayfa).
import { render } from '@testing-library/react'
import type { ReactElement } from 'react'
import { createMemoryRouter, RouterProvider } from 'react-router'

export function renderWithRouter(ui: ReactElement, path = '/', extra: { path: string; element: ReactElement }[] = []) {
  const router = createMemoryRouter([...extra, { path: '*', element: ui }], { initialEntries: [path] })
  return { router, ...render(<RouterProvider router={router} />) }
}
