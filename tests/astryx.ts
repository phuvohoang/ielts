import { expect, type Locator } from "@playwright/test";
/** Select by the domain value, then exercise Astryx's real popup and option. */
async function optionLabel(control: Locator, value: string) {
  control = control.and(control.page().getByRole("combobox"));
  const source = await control.getAttribute("data-option-map");
  if (!source)
    throw Error("Selector is missing its available value/label mapping");
  const options = JSON.parse(source) as { value: string; label: string }[];
  const option = options.find((o) => o.value === value);
  if (!option) throw Error(`No option for ${value}`);
  return option.label;
}
export async function selectValue(control: Locator, value: string) {
  control = control.and(control.page().getByRole("combobox"));
  const label = await optionLabel(control, value);
  await control.click();
  await control
    .page()
    .getByRole("option", { name: label, exact: true })
    .click();
}
export async function expectSelected(control: Locator, value: string) {
  control = control.and(control.page().getByRole("combobox"));
  await expect(control).toContainText(await optionLabel(control, value));
}
