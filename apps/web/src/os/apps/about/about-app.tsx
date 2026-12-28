import { AboutSystemApp } from '@atom63/os63/about'
import { openSettings } from '../settings/open-settings'

const openAbout = () => openSettings('about')

export function AboutApp() {
  return <AboutSystemApp onMoreInfo={openAbout} />
}
