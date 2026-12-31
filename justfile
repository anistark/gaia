_default:
    @just --list

# Get the packages Gaia needs
install:
    pnpm install

# Run the app and reload it as you edit
dev *args:
    pnpm dev {{args}}

# Check the date, text, myth and link logic
test:
    pnpm test

# Check every myth article and place against Wikipedia
check-myths:
    pnpm check:myths

# Make a static site in dist/
build:
    pnpm build

# Serve that build so you can try it
preview:
    pnpm preview

# Rebuild the borders. Needs the full path to cliopatria.geojson
borders file:
    pnpm data:borders "{{file}}"

# Rebuild the events from Wikidata
events:
    pnpm data:events

# Redraw the kingdoms of myth from the points in the script
shapes:
    pnpm data:shapes
