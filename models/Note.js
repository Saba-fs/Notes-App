
const mongoose = require("mongoose")

//Define note schema

const noteSchema = new mongoose.Schema({

    title: {
        type: String,
        required: true
    },
    content: { type: String, required: true },
},
    { timestamps: true }
)

//create model
const Note = mongoose.model("Note", noteSchema)
module.exports = Note
