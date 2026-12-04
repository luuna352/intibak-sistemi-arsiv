// Dil önerisinin yaygın ders adlarını ve belirsiz adları ayırt etmesi doğrulanır.
import { describe, expect, it } from 'vitest'
import { guessLanguage } from './courseLanguage'

describe('guessLanguage', () => {
  it.each([
    ['Object Oriented Programming', 'EN'],
    ['Algorithms and Programming 1', 'EN'],
    ['Introduction to Computer Science', 'EN'],
    ['Physics 1', 'EN'],
    ['Calculus 2', 'EN'],
    ['Linear Algebra', 'EN'],
    ['Technical English 1', 'EN'],
    ['Computer Organization', 'EN'],
    ['Veri Yapıları', 'TR'],
    ['Kariyer Planlama', 'TR'],
    ['Diferansiyel Denklemler', 'TR'],
    ['Mantık Devreleri Ve Tasarımı', 'TR'],
    ['Web Teknolojileri', 'TR'],
    ['Olasılık ve İstatistik', 'TR'],
    ['Türk Dili 1', 'TR'],
    ['Atatürk İlkeleri Ve İnkılap Tarihi 1', 'TR'],
    ['Araştırma Teknikleri', 'TR'],
    ['Elektronik Devreleri', 'TR'],
    ['', null],
    ['XYZ 101', null],
  ] as const)('%s → %s', (name, expected) => {
    expect(guessLanguage(name)).toBe(expected)
  })

  it.each([...'çğıöşüÇĞİÖŞÜ'])('Türkçeye özgü %s harfi İngilizce sözcüklerden önce gelir', (letter) => {
    expect(guessLanguage(`Computer Science ${letter}`)).toBe('TR')
  })

  it('büyük harf, noktalama, sayı ve Roma rakamları öneriyi değiştirmez', () => {
    expect(guessLanguage('  INTRODUCTION--TO COMPUTER/SCIENCE IV 101 ')).toBe('EN')
    expect(guessLanguage('KARIYER, PLANLAMA II')).toBe('TR')
    expect(guessLanguage('I II III IV V VI IX X 123')).toBeNull()
  })

  it('iki dilin kelime sayısını karşılaştırır, eşitlikte karar vermez', () => {
    expect(guessLanguage('Computer Science ve')).toBe('EN')
    expect(guessLanguage('Bilgisayar ve programming')).toBe('TR')
    expect(guessLanguage('Computer bilgisayar')).toBeNull()
    expect(guessLanguage('Web')).toBeNull()
  })
})
