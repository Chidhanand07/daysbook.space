import theme from './theme.css?inline'

/** The design's rules build on each other, so their order matters: shared (always loaded), page, theme, then the page's last word */
export const Styles = ({ page, late }: { page?: string; late?: string }) => (
  <>
    {page && <style>{page}</style>}
    <style>{theme}</style>
    {late && <style>{late}</style>}
  </>
)
