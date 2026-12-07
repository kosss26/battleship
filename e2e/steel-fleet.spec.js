import { test, expect, uid, expectNoPageErrors } from './helpers.js'

test('Steel silhouettes load in the showroom; Regent keeps its own sprites', async ({ page }, testInfo) => {
  await page.goto('/fleet/regent')
  for (const size of [4, 3, 2, 1]) {
    await page.locator(`[data-regent-pick="${size}"]`).click()
    await page.getByRole('button', { name: 'Сравнить с обычным' }).click()
    await expect(page.locator(`.regent-ship-stage [data-steel-ship="${size}"]`)).toBeVisible()
    const asset = await page.request.get(`/art/naval/steel-${size}.webp`)
    expect(asset.ok()).toBe(true)
    expect(asset.headers()['content-type']).toContain('image/webp')
    if (size === 4) await page.screenshot({path: testInfo.outputPath('steel-showroom.png'), animations:'disabled'})
  }
  await page.getByRole('button', { name: 'Вернуть «Регент»' }).click()
  await expect(page.locator('.regent-ship-stage [data-regent-class="1"]')).toBeVisible()
  await expect(page.locator('.regent-ship-stage [data-steel-ship]')).toHaveCount(0)
})

test('a standard battle uses Steel for your fleet without revealing the opponent fleet', async ({ newPlayer }, testInfo) => {
  const page = await newPlayer(`Стальной флот ${uid()}`)
  await page.getByText('Против ИИ').click()
  await page.getByText('Мастер').click()
  await expect(page.getByText('Расстановка флота')).toBeVisible()
  await page.getByRole('button', { name: 'Случайно' }).click()
  await expect(page.locator('.water [data-steel-ship]')).toHaveCount(10)
  await page.screenshot({path: testInfo.outputPath('steel-placement.png'), animations:'disabled'})
  await page.getByRole('button', { name: 'Готов к бою' }).click()
  await expect(page.getByText('Ваш ход')).toBeVisible()
  await expect(page.locator('.water').first().locator('[data-steel-ship]')).toHaveCount(0)
  await expect(page.locator('.water').last().locator('[data-steel-ship]')).toHaveCount(10)
  await page.screenshot({path: testInfo.outputPath('steel-battle.png'), animations:'disabled'})
  expectNoPageErrors(page)
})
