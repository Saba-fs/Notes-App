const http = require("http")
const fs = require("fs")
const path = require("path")
const { URL } = require("url")

const publicPath = path.join(__dirname, "public")

const notesFile = path.join(__dirname, "data", "notes.json")

const server = http.createServer(async (req, res) => {

    const url = req.url
    const method = req.method
    const parsedUrl = new URL(req.url, `http://${req.headers.host}`)

    console.log("request received")
    console.log("URL:", url)
    console.log("Method:", method)

    //GET API

    if (url === "/api/notes" && method === "GET") {
        try {
            const data = await fs.promises.readFile(notesFile, "utf-8")
            const notes = JSON.parse(data)

            res.writeHead(200, { "content-type": "application/json" })
            res.end(JSON.stringify(notes))
            return
        } catch (error) {

            res.writeHead(500, { "content-type": "application/json" })
            res.end(JSON.stringify({ message: "Failed to fetch notes." }))
            return
        }
    }

    //POST API

    if (url === "/api/notes" && method === "POST") {

        let body = ""
        // Receive data chunks
        req.on("data", (chunk) => { body += chunk.toString() })
        // When all data is received
        req.on("end", async () => {
            let newNoteData

            try {
                newNoteData = JSON.parse(body)
            } catch (error) {
                res.writeHead(400, { "content-type": "application/json" })
                res.end(JSON.stringify({ message: "Invalid JSON" }))
                return
            }

            if (!newNoteData || typeof newNoteData !== "object" ||
                typeof newNoteData.title !== "string" || typeof newNoteData.content !== "string" ||
                !newNoteData.title.trim() || !newNoteData.content.trim()) {

                res.writeHead(400, { "content-type": "application/json" })
                res.end(JSON.stringify({ message: "Title and content are required" }))
                return
            }
            try {
                // Read existing notes
                const data = await fs.promises.readFile(notesFile, "utf-8")
                const notes = JSON.parse(data)

                // create new note
                const newNote = {
                    id: Date.now(),
                    title: newNoteData.title.trim(),
                    content: newNoteData.content.trim(),
                    createdAt: new Date().toISOString()
                }

                // add note to array
                notes.push(newNote)

                // save updated notes
                await fs.promises.writeFile(notesFile, JSON.stringify(notes, null, 2))
                res.writeHead(201, { "content-type": "application/json" })
                res.end(JSON.stringify(newNote))

            } catch (error) {
                console.log("POST api error:", error)

                res.writeHead(500, { "content-type": "application/json" })
                res.end(JSON.stringify({ message: "Failed to create note" }))
            }

        })
        return
    }

    //DELETE API

    if (parsedUrl.pathname === "/api/notes" && method === "DELETE") {

        const rawId = parsedUrl.searchParams.get("id")

        if (!rawId || !Number.isFinite(Number(rawId))) {
            res.writeHead(400, { "content-type": "application/json" })
            return res.end(JSON.stringify({ message: "Valid note ID is required" }))
        }
        const id = Number(rawId)

        try {
            const data = await fs.promises.readFile(notesFile, "utf-8")
            const notes = JSON.parse(data)

            const updatedNotes = notes.filter(note => note.id !== id)

            if (notes.length === updatedNotes.length) {
                res.writeHead(404, { "content-type": "application/json" })
                return res.end(JSON.stringify({ message: "Note not found" }))
            }

            await fs.promises.writeFile(notesFile, JSON.stringify(updatedNotes, null, 2))

            res.writeHead(200, { "content-type": "application/json" })
            res.end(JSON.stringify({ message: "Note deleted successfully" }))

        } catch (error) {

            console.log("Delete api error:", error)

            res.writeHead(500, { "content-type": "application/json" })
            res.end(JSON.stringify({ message: "Failed to delete note" }))
        }
        return
    }

    //static file routes
    const routes = {
        "/": "index.html",
        "/index.html": "index.html",
        "/style.css": "style.css",
        "/script.js": "script.js"
    }

    // check GET request
    if (method === "GET" && routes[url]) {

        const filePath = path.join(publicPath, routes[url])

        fs.readFile(filePath, (err, data) => {
            if (err) {
                res.writeHead(500, { "content-type": "text/plain" })
                res.end("internal server error")
                return
            }

            const ext = path.extname(filePath)

            const contentTypes = {
                ".html": "text/html",
                ".css": "text/css",
                ".js": "application/javascript"
            }

            res.writeHead(200, { "content-type": contentTypes[ext] })
            res.end(data)
        })
        return

    } else {
        res.writeHead(404, { "content-type": "text/plain" })
        res.end("404 page not found")
    }

})



async function initializeServer() {
    try {
        // Create data directory if it doesn't exist
        await fs.promises.mkdir(path.dirname(notesFile), { recursive: true })

        // Check whether notes.json exists
        await fs.promises.readFile(notesFile, "utf-8")
        console.log("notes.json file already exists")

    } catch (error) {
        if (error.code === "ENOENT") {
            console.log("notes.json not found.Creating file..")

            //crate empty JSON array
            await fs.promises.writeFile(notesFile, "[]")
            console.log("notes.json created successfully.")
        } else {
            console.log("Error initializing notes file:", error)
            return
        }
    }

    // start server only after file initialization
    server.listen(3000, () => {
        console.log('Server running at the PORT 3000')
    })
}


initializeServer()

