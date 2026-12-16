# Managing productions

The production editor runs on your computer. It does not publish changes itself.

1. Open `tools/production-editor.html` in Chrome or Edge. Choose the website root folder and allow the browser to edit it.
2. Edit a production or select **Add production**. Enter the page name, show details, and any cast members. Use **Move up** and **Move down** to set the order shown on the homepage and shows page.
The **About the show** field supports bold, italic, links, and bulleted lists using its formatting buttons. Leave a blank line between paragraphs or before and after a list. Select bullet lines and use **Indent bullet** or **Outdent bullet** to adjust their nesting. For links, replace `https://example.com` with the destination.

3. Choose a poster from your computer and enter its year. When you save, the editor copies it to `images/shows/` with a filename such as `2027-joseph.jpg`.
4. Select **Save changes**. The editor updates the productions file, homepage, shows page, and production pages. Preview the site and publish the changed files in the usual way.

When a production is removed or its page name changes, the editor offers to delete the old page after saving. It also offers to delete removed or replaced posters when no site text references their filenames. Confirm each deletion; shared posters are kept. Removing a production does not add it to the past-shows archive. Keep the production comments in each listings page; the editor uses them to find the cards.

Only publish information and photos you have permission to share. Ticket links must begin with `https://`. Back up the file before making large changes.

## Managing past shows

1. Open `tools/past-shows-editor.html` in Chrome or Edge. Select **Choose website folder**, choose the site’s root folder (the folder containing `images` and `productions`), and allow the browser to edit it.
2. Select **Add past show**, enter the title and year, and choose a poster from your computer. You can also select an existing show to edit or remove it.
3. Select **Save changes**. The editor saves each selected poster directly to `images/previous-shows/` using a filename such as `2025-mary-poppins.jpg`, and updates `productions/past-shows.json` and `links/previous-shows.html`. If a filename already exists, rename the existing file or change the title before saving.
4. When you remove an entry or replace its poster, the editor checks for other references and offers to delete an unused poster after saving. Confirm each deletion; shared posters are kept.
5. Preview the archive, then publish the updated JSON, page, and poster files in the usual way. The editor does not publish changes. Keep the past-show comments in the archive page; the build uses them to find the cards.
