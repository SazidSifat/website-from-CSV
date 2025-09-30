import React from "react";

export default function Contact() {
    return (
        <section className="contact">
            <h2>Contact Us</h2>
            <p>Phone: {{ phone }}</p>
            <p>Address: {{ address }}</p>
        </section>
    );
}