"""Locate the seeded fixtures even when Sunday seeding skips an unfinished game."""
def demo_games(page, base):
    page.goto(base+'Desk/Games?club=1')
    upcoming, past = page.locator('.box.rows').all()
    def game_id(row):
        return row.get_attribute('href').split('/')[-1]
    return (game_id(upcoming.locator('.rowgame').filter(has_text='Sunday Pickup').first),
            game_id(upcoming.locator('.rowgame').filter(has_text='Midweek Kickabout').first),
            game_id(past.locator('.rowgame').filter(has_text='Sunday Pickup').first))
