// fixtures/hooks-fixture.ts
import { test as baseTest } from '@fixtures/pom-fixture';

type HooksFixtureType = {
  gotoUrl: void;
  logout: void;
};

export const test = baseTest.extend<HooksFixtureType>({
  gotoUrl: async ({ loginPage }, use) => {
    await loginPage.gotoOrangeHrm(); // Actúa como beforeEach bajo demanda
    await use();
  },
});

export { expect } from '@playwright/test';