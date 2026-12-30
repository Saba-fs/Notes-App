
require("dotenv").config()

const http = require("http")
const fs = require("fs")
const path = require("path")
const { URL } = require("url")

const mongoose = require("mongoose")
const connectDB = require("./config/db")
const Note = require("./models/Note")

const publicPath = path.join(__dirname, "public")

const server = http.createServer(async (req, res) => {

    const parsedUrl = new URL(req.url, `http://${req.headers.host}`)
    const url = parsedUrl.pathname
    const method = req.method

    console.log("URL:", url)
    console.log("Method:", method)

    //GET API - fetch all notes

    if (url === "/api/notes" && method === "GET") {
        try {

            const notes = await Note.find().sort({ createdAt: -1 })
            res.writeHead(200, { "content-type": "application/json" }) //content-type: application/json tells the browser that the response contains JSON data.
            res.end(JSON.stringify(notes))
            return

        } catch (error) {
            console.log("GET API error:", error)
            res.writeHead(500, { "content-type": "application/json" })
            res.end(JSON.stringify({ message: "Failed to fetch notes." }))
            return
        }
    }

    //POST API - create a new note

    if (url === "/api/notes" && method === "POST") {

        let body = "" //When the client sends data, Node.js receives that data in chunks.We need an empty string to collect those chunks.

        // Receive data chunks
        req.on("data", (chunk) => { body += chunk.toString() })

        // When all data is received
        req.on("end", async () => {
            let newNoteData
            try {
                newNoteData = JSON.parse(body)

               if (!newNoteData || typeof newNoteData !== "object" ||
                typeof newNoteData.title !== "string" || typeof newNoteData.content !== "string" ||
                !newNoteData.title.trim() || !newNoteData.content.trim()) {

                res.writeHead(400, { "content-type": "application/json" })
                res.end(JSON.stringify({ message: "Title and content are required" }))
                return
            }

            // create and save note in mongoDB
            const newNote=await Note.create({
                title:newNoteData.title.trim(),
                content:newNoteData.content.trim()
            })
            res.writeHead(201,{"content-type":"application/json"})
            res.end(JSON.stringify(newNote))

            } catch (error) {

                console.log("POST API error:", error)

                const isInvalidJSON = error instanceof SyntaxError
                res.writeHead(isInvalidJSON ? 400 : 500,  { "content-type": "application/json" })
                res.end(JSON.stringify({ message: isInvalidJSON?"Invalid JSON":"Failed to create note" }))
            
            }

        })
        return
    }

    //DELETE API

    if (url === "/api/notes" && method === "DELETE") {

        const id = parsedUrl.searchParams.get("id")

        if (!id || !mongoose.isValidObjectId(id)) {

            res.writeHead(400, { "content-type": "application/json" })
            res.end(JSON.stringify({ message: "Valid note ID is required" }))
            return
        }

        try {

            const deletedNote=await Note.findByIdAndDelete(id)
            if(!deletedNote){
                res.writeHead(400,{"content-type":"application/json"})
                res.end(JSON.stringify({message:"Note not found"}))
                return
            }
            res.writeHead(200,{"content-type":"application/json"})
            res.end(JSON.stringify({message:"Note deleted successfully"}))

        } catch (error) {

            console.log("DELETE API error:", error)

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

//connect mongoDB and start server

async function initializeServer() {
    try {
        
        await connectDB()
        server.listen(3000,()=>{
            console.log("server running at port 3000")
        })

    } catch (error) {
        
        console.log("Server initialization failed",error.message)
        process.exit(1)
    }

}

initializeServer()
