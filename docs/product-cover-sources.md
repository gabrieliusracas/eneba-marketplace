# Storefront asset provenance

The 32 product covers and four campaign banners in `frontend/public/images/demo/`
were generated for this demo with ImageGen during the December 11 storefront
review, then exported to WebP. The local generation record and retained PNG
outputs were checked against the shipped files. All 36 WebPs matched distinct
generated PNGs after decoding and resampling both versions. Git first records
these assets in `868d4ea` and contains no earlier versions under that image tree.

The Play Portal logo is a project-specific SVG created during the same
storefront review. The favicon PNGs were made for that identity. The session
records their creation, and Git introduces the logo and all three favicon
sizes together in `7a1a5fd`.

The earlier publisher and press-kit research predates the decision to use
generated artwork. The recorded sources for the shipped files are the local
generation outputs and the project logo work. Game titles and platform names
identify the demo listings and their compatibility. The storefront is an
unofficial assignment demo.

Plus Jakarta Sans is self-hosted with its [OFL license](../frontend/public/fonts/plus-jakarta-sans-OFL.txt).
