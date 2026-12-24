# InvestiAI browser navigation and reference workflows

## Browser history behavior

InvestiAI uses the browser History API for in-app navigation. Opening an in-app destination creates a history entry and updates the URL query string. The browser's Back and Forward controls, Windows `Alt + Left` / `Alt + Right`, and the app header back arrow therefore traverse the same in-app history.

The URL stores the current workspace view and relevant context:

- `view`: current page (for example `AI Report Studio`, `AI Investigation Advisor`, `Downloads`, or `Case Detail`)
- `case`: selected case ID where a page is case-specific
- `tab`: selected Case Detail tab
- `step`: current AI Report Studio step
- `report`: selected report when editing a report

The app records the scroll position of the page being left and restores it when navigating Back or Forward. When a case-specific route is restored, the case record and its detail collections are reloaded before the saved scroll position is applied. Deep links opened directly create a Dashboard history entry beneath the requested view, so the first Back action returns to the InvestiAI dashboard instead of immediately leaving the application.

### Expected navigation sequence from the reference recording

1. **AI Report Studio** opens the six-stage report flow: Case → Documents → AI reading → Notes → Generate → Report. The stepper and Continue/Back controls create history entries. Each step is therefore traversable with browser Back and Forward. Selecting a case updates the route context without creating a redundant page entry.
2. **AI Investigation Advisor** opens its two-column case-context and chat workspace. Selecting a case loads its context. The editable “What's known so far” text is retained while navigating away and returning during the same app session; chat exchanges are rehydrated from case events.
3. **Downloads** opens Reports & Downloads with text search, insurer, investigation type and status filters. **View Case** opens the selected case workspace. **Open Report** opens the report editor. **Checklist PDF** opens a print-ready checklist in a separate window. **All Docs** expands that case's document list inline; its individual Download actions use short-lived private-storage URLs.
4. **Case Detail** opens Overview by default. Its tabs—Overview, Checklist, Visit Timeline, Evidence, Messages, AI Data Cards, Risk Assessment, Audit Trail and Recommendation—each create their own history entry. Browser Back returns to the previously selected tab, then to the page from which the case was opened. Forward replays the same sequence.
5. The case workspace's **All cases** link returns to the case register as a normal history entry. Back returns to the case workspace.

### Actions that do not create history entries

Changing search text, filters, sort order, dropdown selections, expanding an inline section, opening a modal, or updating a form field is treated as an in-page interaction rather than navigation. Actions that open a separate print/download window remain separate browser windows/tabs.

## Manual QA checklist

- Open AI Report Studio from the sidebar; advance through at least three stages. Press browser Back twice and Forward twice. Confirm both the displayed stage and `step` query value change together.
- Open AI Investigation Advisor; select a case; edit “What's known so far”; go to Downloads; press Back. Confirm the Advisor returns with the same selected case and working-context text.
- From Downloads, click View Case. Select Checklist, Visit Timeline, AI Data Cards, Audit Trail and Risk Assessment. Press Back repeatedly; confirm each previous tab returns. Press Forward to replay them.
- From Case Detail, click All cases. Press Back; confirm the same case and tab return.
- Scroll halfway down a case tab, navigate to another tab, then Back. Confirm the previous tab restores its scroll position.
- Open a copied deep link such as `/?view=Downloads` in a new tab; press Back. Confirm it returns to the InvestiAI Dashboard entry.
- Test Windows `Alt + Left`, `Alt + Right`, browser toolbar Back/Forward, and the InvestiAI header back arrow.
