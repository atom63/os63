import type { FileCommands } from '@/os/files/file-actions'
import { useFileWords } from '@/os/files/file-words'
import { cn } from '@atom63/os63/windowing'
import { Icons } from '@atom63/icons/icons'
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  InputGroup,
  Toolbar,
  ToolbarButton,
  ToolbarGroup,
  ToolbarSeparator,
} from '@atom63/ui-react'
import {
  type AppCommand,
  type AppMenu,
  type AppMenuItem,
  AppMenuItems,
} from '@atom63/ui-react/desktop'
import { Fragment } from 'react'

interface ExplorerPlace {
  name: string
  path: string
}

interface ExplorerAddressRowProps {
  back: AppCommand
  forward: AppCommand
  isNarrow: boolean
  onNavigate: (path: string) => void
  /** The folders from Home down to the one on show. */
  places: readonly ExplorerPlace[]
  /** The search field, or in a narrow window the button that shows it. */
  search: React.ReactNode
  /** The button for the places, in a window with no room for their column. */
  sidebarTool?: React.ReactNode
  up: AppCommand
}

/** Where the window is and the ways out of there: the first row under a File Explorer's title. */
export function ExplorerAddressRow({
  back,
  forward,
  isNarrow,
  onNavigate,
  places,
  search,
  sidebarTool,
  up,
}: ExplorerAddressRowProps) {
  // The ends of the path say the most, so what does not fit is in a menu at its start.
  const shownCount = isNarrow ? 1 : 4
  const hidden = places.slice(0, -shownCount)
  const shown = places.slice(-shownCount)
  return (
    // A plain title bar leaves room above the row. A filled one ends at its edge, so the row brings its own.
    <div className="gap-item os63-retro:pt-1.5 os63-terminal:pt-1.5 flex items-center px-2 pb-1.5 in-data-window-phone:px-0">
      <Toolbar aria-label="Navigation">
        <ToolbarGroup aria-label="History">
          {sidebarTool}
          <CommandButton command={back} icon={<Icons.arrowLeft aria-hidden />} />
          {!isNarrow && <CommandButton command={forward} icon={<Icons.arrowRight aria-hidden />} />}
          <CommandButton command={up} icon={<Icons.arrowUp aria-hidden />} />
        </ToolbarGroup>
      </Toolbar>
      <InputGroup className="min-w-0 flex-1">
        <Breadcrumb aria-label="Address" className="min-w-0 flex-1 px-0.5">
          <BreadcrumbList className="flex-nowrap">
            {hidden.length > 0 && (
              <>
                <BreadcrumbItem>
                  <DropdownMenu>
                    <DropdownMenuTrigger
                      aria-label="Folders above"
                      render={<BreadcrumbLink render={<button type="button" />} />}
                    >
                      <Icons.ellipsis aria-hidden className="size-4" />
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="start">
                      {hidden.map(({ name, path }) => (
                        <DropdownMenuItem key={path} onClick={() => onNavigate(path)}>
                          {name}
                        </DropdownMenuItem>
                      ))}
                    </DropdownMenuContent>
                  </DropdownMenu>
                </BreadcrumbItem>
                <BreadcrumbSeparator />
              </>
            )}
            {shown.map(({ name, path }, index) =>
              index === shown.length - 1 ? (
                <BreadcrumbItem className="min-w-0" key={path}>
                  <BreadcrumbPage className="truncate">{name}</BreadcrumbPage>
                </BreadcrumbItem>
              ) : (
                <Fragment key={path}>
                  <BreadcrumbItem className="min-w-0">
                    <BreadcrumbLink
                      className="truncate"
                      onClick={() => onNavigate(path)}
                      render={<button type="button" />}
                    >
                      {name}
                    </BreadcrumbLink>
                  </BreadcrumbItem>
                  <BreadcrumbSeparator />
                </Fragment>
              )
            )}
          </BreadcrumbList>
        </Breadcrumb>
      </InputGroup>
      {search}
    </div>
  )
}

interface ExplorerCommandBarProps {
  commands: FileCommands
  details: AppCommand
  isNarrow: boolean
  isTrash: boolean
  /** The commands with no button of their own. */
  more: readonly AppMenuItem[]
  sort: AppMenu
  view: readonly AppMenuItem[]
  viewIcon: React.ReactNode
}

/** What can be done with the files: the second row under a File Explorer's title. */
export function ExplorerCommandBar({
  commands,
  details,
  isNarrow,
  isTrash,
  more,
  sort,
  view,
  viewIcon,
}: ExplorerCommandBarProps) {
  const words = useFileWords()
  // With nothing selected in the bin, the command is still the one for files outside it.
  const restore: AppCommand = { ...commands.trash, label: words.putBack }
  // In a narrow window the pane covers the files, so its button is there to close it.
  const detailsButton = (
    <CommandButton
      command={details}
      hasLabel={!isNarrow}
      icon={<Icons.info aria-hidden />}
      pressed={details.checked}
    />
  )
  return (
    <div className="px-2 py-1.5 in-data-window-phone:px-0">
      <Toolbar aria-label="Commands" className="w-full">
        {/* A button with a name is wider around its icon, so it moves out to the arrow above it. */}
        <ToolbarGroup
          aria-label={isTrash ? words.trash : 'New'}
          className={cn((isTrash || !isNarrow) && '-ms-0.75 in-data-window-phone:ms-0')}
        >
          {isTrash ? (
            <CommandButton
              command={commands.emptyTrash}
              hasLabel
              icon={<Icons.trash aria-hidden />}
            />
          ) : (
            <CommandButton
              command={commands.newFolder}
              hasLabel={!isNarrow}
              icon={<Icons.folderPlus aria-hidden />}
            />
          )}
        </ToolbarGroup>
        <ToolbarSeparator />
        <ToolbarGroup aria-label="Files">
          {isTrash ? (
            <CommandButton
              command={restore}
              hasLabel={!isNarrow}
              icon={<Icons.restore aria-hidden />}
            />
          ) : (
            <>
              <CommandButton command={commands.copy} icon={<Icons.copy aria-hidden />} />
              <CommandButton command={commands.paste} icon={<Icons.paste aria-hidden />} />
              <CommandButton command={commands.rename} icon={<Icons.rename aria-hidden />} />
              <CommandButton command={commands.trash} icon={<Icons.trash aria-hidden />} />
            </>
          )}
        </ToolbarGroup>
        <ToolbarSeparator />
        <ToolbarGroup aria-label="Arrange">
          {!isNarrow && (
            <MenuButton
              hasLabel
              icon={<Icons.arrowUpDown aria-hidden />}
              items={sort.items}
              label="Sort"
            />
          )}
          {isNarrow && details.checked ? (
            detailsButton
          ) : (
            <MenuButton hasLabel={!isNarrow} icon={viewIcon} items={view} label="View" />
          )}
          <MenuButton
            icon={<Icons.ellipsis aria-hidden />}
            items={isNarrow ? [sort, 'separator', ...more] : more}
            label="See more"
          />
        </ToolbarGroup>
        {!isNarrow && (
          <ToolbarGroup aria-label="Panes" className="ms-auto -me-0.75">
            {detailsButton}
          </ToolbarGroup>
        )}
      </Toolbar>
    </div>
  )
}

interface CommandButtonProps {
  command: AppCommand
  hasLabel?: boolean
  icon: React.ReactNode
  pressed?: boolean
}

function CommandButton({ command, hasLabel = false, icon, pressed }: CommandButtonProps) {
  return (
    <ToolbarButton
      aria-label={command.label}
      disabled={command.disabled}
      onClick={command.run}
      pressed={pressed}
      size={hasLabel ? 'sm' : 'icon'}
      title={hasLabel ? undefined : command.label}
    >
      {icon}
      {hasLabel && command.label.replace('…', '')}
    </ToolbarButton>
  )
}

interface MenuButtonProps {
  hasLabel?: boolean
  icon: React.ReactNode
  items: readonly AppMenuItem[]
  label: string
}

function MenuButton({ hasLabel = false, icon, items, label }: MenuButtonProps) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <ToolbarButton
            aria-label={label}
            size={hasLabel ? 'sm' : 'icon'}
            title={hasLabel ? undefined : label}
          />
        }
      >
        {icon}
        {hasLabel && (
          <>
            {label}
            <Icons.chevronDown aria-hidden className="size-3.5!" />
          </>
        )}
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start">
        <AppMenuItems items={items} />
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
