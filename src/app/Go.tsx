import type { ComponentProps } from 'react'
import { Link, type NavigateFunction } from 'react-router'

let navigate: NavigateFunction | null = null
export const setNavigate = (fn: NavigateFunction) => { navigate = fn }

/** Moves to another page from code */
export const go = (to: string) => { void navigate?.(to) }

/** A link between pages, without reloading the app */
export const Go = ({ href, ...rest }: Omit<ComponentProps<'a'>, 'href'> & { href: string }) => <Link to={href} {...rest} />
