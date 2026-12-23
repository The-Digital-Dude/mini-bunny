import Script from "next/script"

/** Google Tag Manager for the store. Accepts one or more container IDs, comma separated. */
export default function TagManager({ ids }: { ids: string }) {
  // only well-formed IDs ever reach the inline script
  const list = ids.toUpperCase().split(/[\s,]+/).filter((id) => /^GTM-[A-Z0-9]+$/.test(id))
  return (
    <>
      {list.map((id) => (
        <span key={id}>
          <Script id={`gtm-${id}`} strategy="afterInteractive">{`(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],j=d.createElement(s);j.async=true;j.src='https://www.googletagmanager.com/gtm.js?id='+i;f.parentNode.insertBefore(j,f);})(window,document,'script','dataLayer','${id}');`}</Script>
          <noscript>
            <iframe src={`https://www.googletagmanager.com/ns.html?id=${id}`} height="0" width="0" style={{ display: "none", visibility: "hidden" }} title="Google Tag Manager" />
          </noscript>
        </span>
      ))}
    </>
  )
}
