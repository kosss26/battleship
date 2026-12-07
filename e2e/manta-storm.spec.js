import { test, expect, uid, sql, userId, expectNoPageErrors } from './helpers.js'

test('Manta uses four original sprites; the strait is a separate cosmetic', async ({ newPlayer }, testInfo) => {
  const name = `Манта ${uid()}`
  const page = await newPlayer(name)
  const id = await userId(name)
  await sql('UPDATE users SET gold = 4000, gems = 200 WHERE id = $1', [id])
  await page.reload()
  await page.goto('/shop?tab=collection')
  await page.locator('[data-collection-id="manta"]').click()
  const preview = page.getByRole('dialog')
  await expect(preview.locator('[data-board-theme="theme_storm_strait"]')).toBeVisible()
  await expect(preview.locator('[data-manta-ship]')).toHaveCount(10)
  await expect(preview.locator('[data-buy-id]')).toHaveCount(2)
  for(const size of [1,2,3,4]) {
    const asset = await page.request.get(`/art/naval/manta-${size}.webp`)
    expect(asset.ok()).toBe(true)
    await expect(preview.locator(`[data-manta-ship="${size}"]`).first()).toBeVisible()
  }
  await page.screenshot({path:testInfo.outputPath('manta-preview.png'), animations:'disabled'})
  await page.setViewportSize({width:320,height:660})
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
  await page.setViewportSize({width:390,height:844})
  const equipped = async (item) => {
    await preview.locator(`[data-buy-id="${item}"]`).click()
    await preview.locator(`[data-equip-id="${item}"]`).click()
    await expect(preview.locator(`[data-equip-id="${item}"]`)).toHaveCount(0)
  }
  const profile = async () => (await sql('SELECT data FROM users WHERE id=$1', [id]))[0].data
  await equipped('theme_storm_strait')
  expect((await profile()).equipped).toMatchObject({ ship:'ship_steel', theme:'theme_storm_strait' })
  await equipped('ship_manta')
  expect((await profile()).equipped).toMatchObject({ ship:'ship_manta', theme:'theme_storm_strait' })
  await page.goto('/')
  await page.getByText('Против ИИ').click()
  await page.getByText('Мастер').click()
  await page.getByRole('button', { name:'Случайно' }).click()
  await expect(page.locator('.water[data-board-theme="theme_storm_strait"] [data-manta-ship]')).toHaveCount(10)
  await page.screenshot({path:testInfo.outputPath('manta-placement.png'), animations:'disabled'})
  await page.getByRole('button', { name:'Готов к бою' }).click()
  await expect(page.getByText('Ваш ход')).toBeVisible()
  await expect(page.locator('.water').first().locator('[data-manta-ship]')).toHaveCount(0)
  await page.locator('button[aria-label].cursor-crosshair').first().click()
  await expect(page.locator('[data-shell]').first()).toBeVisible()
  expectNoPageErrors(page)
})
