# Writing format

`# +kind` adds to an existing chapter of the level's guidebook. Inside a chapter:

    ### Heading        - bullet        1. numbered step        [ ] checklist item
    ! safety note      > story or saying
    ~lines 4                      four writing lines
    ~box Draw your tree 140       a labelled drawing space, height in points
    ~grid bird:Bird, leaf:Leaf    a picture grid to tick (names come from src/components/motifs.ts)
    ~table Date|Weather|Notes x5  a blank record table with five rows
    ~art acorn                    a centered illustration

The book editor also uses `~art tree small` (or `large`), `~photo <file>.jpg normal What it shows` for an uploaded picture, and two columns written as `~side`, the left side, `~next`, the right side, `~end`, each marker on its own line.
