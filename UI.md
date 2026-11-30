# UI fix list

Source: the full app-flow UI review (issues 1–24). App = `app/` (branch `fix/qa-review`).
Status: `[ ]` todo · `[x]` done · `[~]` partial / needs decision · `[-]` won't fix (reason given)

## Progress notes

- Checks: `tsc`, `pnpm lint`, `pnpm test` (106 pass), `pnpm format:check` and `pnpm build` are green. **Not yet checked in a browser**: no local Go API was running, so every item below still needs a pass on a phone.
- New shared pieces (documented in `src/components/ui/README.md`):
  - `ui/validation.ts` + `ui/validation-scope.tsx`: every `Field`, `Checkbox` and `ChoiceChips` cancels the browser bubble and shows a pt-BR message under the control, then focuses the first invalid one (7, 13).
  - `ui/date-input.tsx`: `DateInput` / `DateTimeInput`, typed as `dd/mm/aaaa` and 24-hour `hh:mm`. They replace all 8 native date/datetime inputs and keep ISO values, so callers did not change (7).
  - `ui/choice-chips.tsx`: radio chips for short lists (24, 11).
  - `workflows/decision-form.tsx`: pick a decision, write the reply, then confirm. Used for adoption requests, surrenders and follow-up reviews (4, 5, 6, 14).
  - `BottomSheet`: `closeOnBack`, an explicit Escape handler, and focus on the dialog itself when it opens (17, 19).
- Submit buttons are no longer disabled until a text is long enough (decisions, surrenders, withdrawal, appointment cancel, reason sheets, follow-ups, termo, denúncia, availability). Pressing one now explains what's missing.

## Adoption request, ONG side

- [x] **1. Screening answers hidden behind "Ver perfil do adotante".** The request page has a "Triagem" section with the answers and the date they were sent, or "O adotante ainda não respondeu à triagem." The adopter sheet and the chat header keep them too.
- [x] **2. "Quem mora com você?" vs "Quem mora junto".** `SCREENING_LABELS` (in `adopter-profile-sheet.tsx`) feeds the form, the ONG view and the adopter's own summary. That summary had a third label ("Família").
- [x] **3. Unchecked boxes read as statements.** Shown as `“Tenho outros animais”: marcado / não marcado` with a checked/empty box icon.
- [x] **4. Decision buttons disabled with no explanation; same on surrenders.** `DecisionForm` keeps the submit enabled. The hint says the reply is required for every decision (at least 5 characters), and a missing choice or reply gets a message.
- [x] **5. Big Aprovar right above Pedir informações / Recusar.** The decision is now a chip choice (Pedir informações · Aprovar · Recusar), with a line about what happens next. One confirm button is labeled and colored after the choice ("Aprovar pedido" green, "Recusar pedido" red), so no single tap decides.
- [x] **6. Reply stays after sending.** The choice and the reply clear once Go accepts the decision.

## Wording and empty states

- [x] **7. Browser validation in English; dates as mm/dd/yyyy.** See the progress notes. Messages cover required fields, e-mail, min/max length (with the current count), min/max values and dates, patterns, and "Escolha uma opção" for selects and chips.
- [x] **8. Empty Favoritos.** "Você ainda não favoritou nenhum animal. Toque no coração de um animal para guardá-lo aqui." Discover and hidden lists got their own texts too.
- [x] **9. "Mediada pela ONG".** Now: "Depois do pedido, você e a ONG conversam pelo chat do Petfinder."
- [x] **10. Cão vs Cachorro; Não informado vs Não sei.** `workflows/labels.ts` re-exports `animal-labels.ts`. Every screen says "Cachorro" and "Não informado", and the duplicate sex labels in `animal-attributes-list.tsx` are gone.
- [x] **11. Porte defaulted to Médio.** Go has no "unknown" size (DB check + handler), so a new pet, intake or surrender starts with no porte chosen and the form asks for one. Existing records keep their value. Adding "Não informado" would need an API migration.
- [x] **12. "Fotos ou vídeos" on an image-only input.** `MediaInput` says "Adicionar fotos" unless `accept` includes video.
- [x] **13. Denúncia / triagem / intro show no message.** Covered by 7. On iOS the browser only moved focus, and now a pt-BR message shows under the field.
- [x] **14. "Publicar versão", "Enviar solicitação", decision buttons disabled with no hint.** All enabled. The termo checks its length on submit, because text inserted by the buttons skips the browser's check. "Enviar solicitação" only waits for uploads and says so.
- [x] **15. Disabled "+" has no next step.** The sheet explains what to do and has "Ir para Verificação" (`/ngo/settings?sheet=verification` opens the Verificação sheet) and "Agora não". It tells non-admins to ask whoever administers the ONG, and suspended ONGs get their own text.
- [x] **16. Admin report shows a bare "Animal" link.** `report-subject.tsx` shows the animal's photo, name, species and status, the ONG's name and city, and the post text with its ONG. Private records stay unlinked with an icon. A subject Go no longer shows says "não está mais visível publicamente".

## Layout and navigation

- [x] **17. `/me` sheets ignore Back / Escape.** The `/me` and ONG settings sheets use `closeOnBack`: opening adds a history entry, Back closes the sheet, and closing with X or Escape removes the entry. Next's history fields are kept. Escape also has an explicit handler, because some browsers skip `cancel` after one was prevented.
- [x] **18. Cramped save confirmation.** The sheet footer is a spaced column, an empty error box takes no space, and "Alterações salvas." is a green notice with a check icon.
- [x] **19. Stray outline at the drag handle.** It was the handle's focus ring: `showModal()` focuses the first control. The sheet now focuses the dialog itself (no outline), and Tab reaches the controls as before.
- [x] **20. Admin pages show the adopter nav.** New `AdminTabBar` (Painel · Verificações · Denúncias · Perfil) via `BackendShell isAdmin`, with no notifications bell. `NavigationTab.isExact` keeps Painel from lighting up on sub-pages.
- [x] **21. Personal review lacks "Dados no momento do envio".** For a person, Go saves only their profile fields (CPF, birth date, address…), which is empty if they never filled them, and the section was hidden. It's always shown now, with an explanation when empty.
- [x] **22. Termo merge-field chips wrap unevenly.** They're now full-width rows (label + `{{code}}`), with a line explaining that they insert at the end and are replaced when the termo is created.
- [x] **23. "Pequeno mamífero" chip looks cut off.** It was the scroll overflow. The row now fades at the right edge to show it scrolls, and has end padding so the last chip clears the fade.
- [x] **24. Native dropdowns on the pet form.** Espécie, Sexo, Porte, Nível de energia, Vacinado and Castrado are chips on the pet form, and Espécie, Sexo and Porte on the surrender form. `Select` stays for long lists (ONG responsável, adoção concluída).
