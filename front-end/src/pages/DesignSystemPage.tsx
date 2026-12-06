import { useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { ValidatedForm } from '../components/forms/ValidatedForm'
import { Alert, Badge, Button, Card, ConfirmationDialog, Dialog, Input, LoadingIndicator, PaginationControls, Table, useToast } from '../components/ui'
import './DesignSystemPage.css'

function validateTitle(values: FormData) {
  const title = values.get('title')
  return { title: typeof title === 'string' && title.trim() ? undefined : 'Enter a book title.' }
}

export default function DesignSystemPage() {
  const notify = useToast()
  const form = useRef<HTMLFormElement>(null)
  const titleInput = useRef<HTMLInputElement>(null)
  const [title, setTitle] = useState('')
  const [open, setOpen] = useState(false)
  const [confirmDiscard, setConfirmDiscard] = useState(false)
  const [demoPage, setDemoPage] = useState(4)

  function requestReset() {
    if (title) setConfirmDiscard(true)
    else form.current?.reset()
  }

  function reset() {
    setTitle('')
    setOpen(false)
    setConfirmDiscard(false)
  }

  function discardDraft() {
    // Close the modal before moving focus back to the editable field.
    flushSync(() => form.current?.reset())
    titleInput.current?.focus()
    notify('success', 'Draft discarded.')
  }

  async function copyTitle() {
    try {
      await navigator.clipboard.writeText(title)
      notify('success', 'Title copied to clipboard.')
    } catch {
      notify('error', 'Couldn’t copy the title. Select the text in the Book title field and copy it manually.')
    }
  }

  return (
    <>
      <h1>Design system</h1>
      <div className="design-samples">
        <Card>
          <h2>Inputs, buttons and dialogs</h2>
          <ValidatedForm ref={form} validate={validateTitle} onValidSubmit={() => setOpen(true)} onReset={reset}>
            {(errors) => (
              <>
                <Input
                  ref={titleInput}
                  name="title"
                  label="Book title"
                  hint="Enter a title to preview the dialog."
                  required
                  value={title}
                  onChange={(event) => setTitle(event.target.value)}
                  error={errors.title}
                />
                <div className="sample-actions">
                  <Button type="submit">Preview title</Button>
                  <Button variant="secondary" onClick={copyTitle} disabled={!title.trim()}>Copy title</Button>
                  <Button variant="secondary" onClick={requestReset} disabled={!title && !errors.title}>Reset</Button>
                </div>
              </>
            )}
          </ValidatedForm>
          <Dialog open={open} title="Book preview" onDismiss={() => setOpen(false)}>
            <p className="sample-title">{title}</p>
            <Button variant="danger" onClick={requestReset}>Discard draft</Button>
          </Dialog>
          <ConfirmationDialog
            open={confirmDiscard}
            title="Discard this draft?"
            description={`The title “${title}” will be cleared from the form.`}
            confirmLabel="Discard draft"
            cancelLabel="Keep draft"
            onConfirm={discardDraft}
            onCancel={() => setConfirmDiscard(false)}
          />
        </Card>
        <Card>
          <h2>Status and feedback</h2>
          <div className="sample-badges">
            <Badge>Draft</Badge>
            <Badge tone="info">On order</Badge>
            <Badge tone="success">In stock</Badge>
            <Badge tone="warning">Low stock</Badge>
            <Badge tone="danger">Out of stock</Badge>
          </div>
          <Alert tone="warning">Only two copies remain.</Alert>
          <LoadingIndicator label="Loading inventory…" />
        </Card>
        <Card>
          <h2>Responsive layout</h2>
          <Table caption="Breakpoints and page gutters">
            <thead>
              <tr><th scope="col">Layout</th><th scope="col">Minimum width</th><th scope="col">Gutter</th></tr>
            </thead>
            <tbody>
              <tr><th scope="row">Compact</th><td>0</td><td>1 rem</td></tr>
              <tr><th scope="row">Medium</th><td>48 rem</td><td>1.5 rem</td></tr>
              <tr><th scope="row">Wide</th><td>72 rem</td><td>2 rem</td></tr>
            </tbody>
          </Table>
        </Card>
        <Card>
          <h2>Page navigation</h2>
          <p>Choose a page to preview the controls used with paged API results.</p>
          <PaginationControls
            currentPage={demoPage}
            pageSize={10}
            totalItems={120}
            onPageChange={setDemoPage}
          />
        </Card>
      </div>
    </>
  )
}
