import { Icons } from '@atom63/icons/icons'
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  Toolbar,
  ToolbarButton,
  ToolbarGroup,
} from '@atom63/ui-react'
import type { Editor } from '@tiptap/react'
import { Fragment } from 'react'
import { LINE_FORMATS, LIST_FORMATS, type NoteFormat, TEXT_FORMATS } from '../note-formats'

const FORMAT_GROUPS = [TEXT_FORMATS, LINE_FORMATS, LIST_FORMATS]
const [CHECKLIST] = LIST_FORMATS

interface NoteToolsProps {
  canDelete: boolean
  /** Null while there is no note to write in. */
  editor: Editor | null
  /** The formats at the caret, by id. */
  formats: readonly string[]
  onCreate: () => void
  onDelete: () => void
  /** A list in a narrow window has no note beside it for the tools to act on. */
  isListOnly: boolean
}

export function NoteTools({
  canDelete,
  editor,
  formats,
  isListOnly,
  onCreate,
  onDelete,
}: NoteToolsProps) {
  const run = (format: NoteFormat | undefined) => {
    if (editor) format?.run(editor)
  }
  return (
    <Toolbar aria-label="Note">
      {!isListOnly && (
        <>
          <ToolbarGroup aria-label="Delete">
            <ToolbarButton
              aria-label="Delete note"
              disabled={!canDelete}
              onClick={onDelete}
              size="icon"
            >
              <Icons.trash aria-hidden />
            </ToolbarButton>
          </ToolbarGroup>
          <ToolbarGroup aria-label="Format">
            <DropdownMenu>
              <DropdownMenuTrigger
                render={<ToolbarButton aria-label="Format" disabled={!editor} size="icon" />}
              >
                <Icons.type aria-hidden />
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="min-w-45">
                {FORMAT_GROUPS.map((group, index) => (
                  <Fragment key={group[0]?.id}>
                    {index > 0 && <DropdownMenuSeparator />}
                    {group.map(format => (
                      <DropdownMenuCheckboxItem
                        checked={formats.includes(format.id)}
                        closeOnClick
                        key={format.id}
                        onCheckedChange={() => run(format)}
                      >
                        {format.label}
                      </DropdownMenuCheckboxItem>
                    ))}
                  </Fragment>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
            <ToolbarButton
              aria-label="Checklist"
              aria-pressed={formats.includes('checklist')}
              disabled={!editor}
              onClick={() => run(CHECKLIST)}
              size="icon"
            >
              <Icons.checkSquare aria-hidden />
            </ToolbarButton>
          </ToolbarGroup>
        </>
      )}
      <ToolbarGroup aria-label="New">
        <ToolbarButton aria-label="New note" onClick={onCreate} size="icon">
          <Icons.edit aria-hidden />
        </ToolbarButton>
      </ToolbarGroup>
    </Toolbar>
  )
}
