import { useState } from 'react'
import { Alert, Badge, Button, Card, Dialog, Input, LoadingIndicator, Table } from '../components/ui'
import './DesignSystemPage.css'

export default function DesignSystemPage() {
  const [title, setTitle] = useState('')
  const [attempted, setAttempted] = useState(false)
  const [open, setOpen] = useState(false)

  function reset() {
    setTitle('')
    setAttempted(false)
    setOpen(false)
  }

  return (
    <>
      <h1>Design system</h1>
      <div className="design-samples">
        <Card>
          <h2>Inputs, buttons and dialogs</h2>
          <form onSubmit={(event) => {
            event.preventDefault()
            setAttempted(true)
            if (title.trim()) setOpen(true)
          }}>
            <Input
              label="Book title"
              hint="Enter a title to preview the dialog."
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              error={attempted && !title.trim() ? 'Enter a book title.' : undefined}
            />
            <div className="sample-actions">
              <Button type="submit">Preview title</Button>
              <Button variant="secondary" onClick={reset} disabled={!title && !attempted}>Reset</Button>
            </div>
          </form>
          <Dialog open={open} title="Book preview" onDismiss={() => setOpen(false)}>
            <p className="sample-title">{title}</p>
            <Button variant="danger" onClick={reset}>Discard draft</Button>
          </Dialog>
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
      </div>
    </>
  )
}
