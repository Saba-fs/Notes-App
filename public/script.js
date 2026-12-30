
const API_URL = "/api/notes"

const noteForm=document.getElementById("noteForm")
const noteTitle=document.getElementById("noteTitle")
const noteContent=document.getElementById("noteContent")

const notesContainer = document.getElementById("notesContainer")

//function to fetch all notes

async function fetchNotes() {
    try {
        const response = await fetch(API_URL)

        if(!response.ok){
            throw new Error("Failed to fetch notes.")
        }
        const notes = await response.json()
        console.log(notes)

        renderNotes(notes)

    } catch (error) {
        console.log("Error fetching notes:", error)
    }
}


// function to add new note

async function addNote(title,content) {
    
    try {
        
        const response=await fetch(API_URL,{
            method:"POST",
            headers:{"Content-Type":"application/json"},
            body:JSON.stringify({
                title:title,
                content:content })
        })
        if (!response.ok) {
            throw new Error("Failed to create note")
        }

        const newNote=await response.json()
        console.log("note created:",newNote)

        await fetchNotes()

    } catch (error) {
        console.log("Error adding note:",error)
    }
}

// function to delete a note

async function deleteNote(id){
    try {
        const response=await fetch(`/api/notes?id=${id}`,{
            method:"DELETE"
        })
        if(!response.ok){
            throw new Error("Failed to delete note")
        }
        const data=await response.json()
        console.log(data.message)

       await fetchNotes()

    } catch (error) {
        console.log("Error deleting note:",error)
    }
}

// function to display notes

function renderNotes(notes){

    notesContainer.innerHTML=""

    notes.forEach((note)=>{
        const noteElement = document.createElement("div")
        noteElement.className = "note-card"

        noteElement.innerHTML = `
            <h3>${note.title}</h3>
            <p>${note.content}</p>
            <small>${new Date(note.createdAt).toLocaleString()}</small>
            <button class="delete-btn" onclick="deleteNote('${note._id}')">Delete</button>
        `
        notesContainer.appendChild(noteElement)
    })

}

noteForm.addEventListener("submit",async(event)=>{
        event.preventDefault()

        const title=noteTitle.value.trim()
        const content=noteContent.value.trim()

        if(!title || !content){
            alert("Please enter both title and content")
            return
        }
        await addNote(title,content)
        noteForm.reset()

    })

fetchNotes()

