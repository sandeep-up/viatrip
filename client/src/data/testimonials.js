import images from "../assets/images";

const testimonials = {
  eyebrow: "Pilgrim Stories",
  title: "Trusted by families across India",
  description:
    "Real yatris, real journeys. Here's what our pilgrims say after returning home.",

  items: [
    {
      id: 1,
      name: "Anjali & Rakesh Sharma",
      city: "Jaipur, Rajasthan",
      trip: "Braj Parikrama — Mathura & Vrindavan",
      rating: 5,
      quote:
        "The Govardhan parikrama was the most peaceful morning of our lives. The ViaTrip team took care of everything — we only had to close our eyes and pray.",
      avatar: images.avatars[1],
    },
    {
      id: 2,
      name: "Meera Krishnan",
      city: "Coimbatore, Tamil Nadu",
      trip: "Varanasi Classic Darshan",
      rating: 5,
      quote:
        "As a solo woman traveller, I felt safe and cared for the entire trip. The sunrise boat ride and Ganga aarti seats were unforgettable.",
      avatar: images.avatars[2],
    },
    {
      id: 3,
      name: "Deepak Verma",
      city: "Pune, Maharashtra",
      trip: "Ayodhya Ram Mandir Yatra",
      rating: 5,
      quote:
        "Ram Mandir darshan was smooth and reverent, thanks to ViaTrip's arrangements. The panditji they sent for our sankalp made it deeply personal.",
      avatar: images.avatars[3],
    },
  ],
};

export default testimonials;
